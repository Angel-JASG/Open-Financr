import { PrismaClient, Prisma } from "../src/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { hash } from "bcryptjs"
import "dotenv/config"

const url = process.env.DATABASE_URL
if (!url) throw new Error("DATABASE_URL not set")

// Never seed a production database: this script creates demo accounts and can
// wipe existing data when SEED_RESET=true.
if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run the seed script with NODE_ENV=production.")
  console.error("Seeding is for local development and disposable databases only.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString: url })
const prisma = new PrismaClient({ adapter })

/**
 * The seed sets a nice-looking balance per account, but balances are derived
 * from initialBalance + transactions. Backfill initialBalance so that the
 * derived value equals the seeded balance. Without this, the first transaction
 * edit would overwrite every account balance with a different number.
 */
async function fixOpeningBalances() {
  const accounts = await prisma.account.findMany({ select: { id: true, balance: true } })
  const zero = new Prisma.Decimal(0)

  for (const account of accounts) {
    const [income, expense, transferOut, transferIn] = await Promise.all([
      prisma.transaction.aggregate({ where: { accountId: account.id, type: "income" }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { accountId: account.id, type: "expense" }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { accountId: account.id, type: "transfer" }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { transferAccountId: account.id, type: "transfer" }, _sum: { amount: true } }),
    ])

    const net = new Prisma.Decimal(income._sum.amount ?? zero)
      .sub(expense._sum.amount ?? zero)
      .sub(transferOut._sum.amount ?? zero)
      .add(transferIn._sum.amount ?? zero)

    await prisma.account.update({
      where: { id: account.id },
      data: { initialBalance: new Prisma.Decimal(account.balance).sub(net) },
    })
  }
}

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: "admin@openfinancr.com" } })
  if (existing) {
    if (process.env.SEED_RESET !== "true") {
      console.error("Seed already applied for admin@openfinancr.com.")
      console.error("Re-run with SEED_RESET=true to wipe the demo data (destructive, development only).")
      process.exit(1)
    }
    console.log("SEED_RESET=true: wiping existing data...")
    // ponytail: TRUNCATE CASCADE instead of ordered deleteMany, covers all tables incl. future ones
    await prisma.$executeRawUnsafe(`TRUNCATE "User", "Organization" RESTART IDENTITY CASCADE`)
  }

  const hashed = await hash("admin123", 12)

  // ── Organización Personal ──
  const personalOrg = await prisma.organization.create({
    data: { name: "Finanzas Personales", type: "personal", currency: "MXN" },
  })

  // ── Organización Negocio ──
  const businessOrg = await prisma.organization.create({
    data: { name: "TechSolve MX", type: "business", currency: "MXN" },
  })

  await prisma.user.create({
    data: {
      name: "Admin Demo", email: "admin@openfinancr.com", password: hashed,
      activeOrgId: personalOrg.id,
      memberships: {
        create: [
          { organizationId: personalOrg.id, role: "owner" },
          { organizationId: businessOrg.id, role: "owner" },
        ],
      },
    },
  })

  // ═══════════════════════════════════════
  // PERSONAL ORG DATA
  // ═══════════════════════════════════════
  const pBank = await prisma.account.create({ data: { name: "BBVA Débito", type: "bank", balance: 45780.50, organizationId: personalOrg.id } })
  const pCash = await prisma.account.create({ data: { name: "Efectivo", type: "cash", balance: 3200, organizationId: personalOrg.id } })
  await prisma.account.create({ data: { name: "Santander Crédito", type: "credit", balance: -8500, organizationId: personalOrg.id } })
  const pInvest = await prisma.account.create({ data: { name: "CETES Directo", type: "investment", balance: 25000, organizationId: personalOrg.id } })

  const pCats = {
    salario: (await prisma.category.create({ data: { name: "Salario", type: "income", color: "#10b981", organizationId: personalOrg.id } })).id,
    freelance: (await prisma.category.create({ data: { name: "Freelance", type: "income", color: "#3b82f6", organizationId: personalOrg.id } })).id,
    inversiones: (await prisma.category.create({ data: { name: "Inversiones", type: "income", color: "#6366f1", organizationId: personalOrg.id } })).id,
    alimentacion: (await prisma.category.create({ data: { name: "Alimentación", type: "expense", color: "#f59e0b", organizationId: personalOrg.id } })).id,
    transporte: (await prisma.category.create({ data: { name: "Transporte", type: "expense", color: "#ef4444", organizationId: personalOrg.id } })).id,
    servicios: (await prisma.category.create({ data: { name: "Servicios", type: "expense", color: "#8b5cf6", organizationId: personalOrg.id } })).id,
    renta: (await prisma.category.create({ data: { name: "Renta", type: "expense", color: "#dc2626", organizationId: personalOrg.id } })).id,
    entretenimiento: (await prisma.category.create({ data: { name: "Entretenimiento", type: "expense", color: "#ec4899", organizationId: personalOrg.id } })).id,
    salud: (await prisma.category.create({ data: { name: "Salud", type: "expense", color: "#06b6d4", organizationId: personalOrg.id } })).id,
    educacion: (await prisma.category.create({ data: { name: "Educación", type: "expense", color: "#84cc16", organizationId: personalOrg.id } })).id,
  }

  const pProject = await prisma.project.create({
    data: { name: "App Freelance", description: "App de delivery para restaurante local", budget: 45000, organizationId: personalOrg.id },
  })

  // Generate 6 months of realistic personal transactions
  // Last six months relative to today, so the dashboard shows current activity.
  const today = new Date()
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
  })
  const personalTx = []
  for (const m of months) {
    const day15 = new Date(`${m}-15`)
    const day01 = new Date(`${m}-01`)
    const day20 = new Date(`${m}-20`)
    personalTx.push(
      { type: "income", amount: 28000, description: "Salario quincenal", accountId: pBank.id, categoryId: pCats.salario, date: day15 },
      { type: "income", amount: 28000, description: "Salario quincenal 2", accountId: pBank.id, categoryId: pCats.salario, date: new Date(`${m}-28`) },
      { type: "expense", amount: 8500, description: "Renta departamento", accountId: pBank.id, categoryId: pCats.renta, date: day01 },
      { type: "expense", amount: 4200 + Math.floor(Math.random() * 2000), description: "Supermercado", accountId: pBank.id, categoryId: pCats.alimentacion, date: new Date(`${m}-${5 + Math.floor(Math.random() * 20)}`) },
      { type: "expense", amount: 1800, description: "Internet + Teléfono", accountId: pBank.id, categoryId: pCats.servicios, date: day15 },
      { type: "expense", amount: 950, description: "Luz CFE", accountId: pBank.id, categoryId: pCats.servicios, date: day20 },
      { type: "expense", amount: 600 + Math.floor(Math.random() * 400), description: "Gasolina", accountId: pCash.id, categoryId: pCats.transporte, date: new Date(`${m}-${10 + Math.floor(Math.random() * 15)}`) },
      { type: "expense", amount: 500 + Math.floor(Math.random() * 800), description: "Restaurante / Comida fuera", accountId: pBank.id, categoryId: pCats.alimentacion, date: new Date(`${m}-${8 + Math.floor(Math.random() * 15)}`) },
    )
  }
  // Extra personal transactions
  personalTx.push(
    { type: "income", amount: 12000, description: "Proyecto freelance landing page", accountId: pBank.id, categoryId: pCats.freelance, date: new Date("2026-03-10") },
    { type: "income", amount: 8500, description: "Consultoría WordPress", accountId: pBank.id, categoryId: pCats.freelance, date: new Date("2026-04-22") },
    { type: "income", amount: 450, description: "Intereses CETES", accountId: pInvest.id, categoryId: pCats.inversiones, date: new Date("2026-06-01") },
    { type: "expense", amount: 3200, description: "Curso online de IA", accountId: pBank.id, categoryId: pCats.educacion, date: new Date("2026-02-10") },
    { type: "expense", amount: 2800, description: "Dentista", accountId: pBank.id, categoryId: pCats.salud, date: new Date("2026-05-12") },
    { type: "expense", amount: 1200, description: "Cine + cena", accountId: pBank.id, categoryId: pCats.entretenimiento, date: new Date("2026-03-20") },
    { type: "expense", amount: 1500, description: "Concierto", accountId: pCash.id, categoryId: pCats.entretenimiento, date: new Date("2026-04-15") },
    { type: "expense", amount: 600, description: "Uber viajes", accountId: pCash.id, categoryId: pCats.transporte, date: new Date("2026-06-05") },
  )

  for (const t of personalTx) {
    await prisma.transaction.create({
      data: { ...t, organizationId: personalOrg.id, projectId: t.description?.toLowerCase().includes("freelance") || t.description?.toLowerCase().includes("consultoría") ? pProject.id : null },
    })
  }

  // ═══════════════════════════════════════
  // BUSINESS ORG DATA
  // ═══════════════════════════════════════
  const bBank = await prisma.account.create({ data: { name: "BBVA Empresarial", type: "bank", balance: 156780.40, organizationId: businessOrg.id } })
  const bCash = await prisma.account.create({ data: { name: "Caja chica", type: "cash", balance: 5000, organizationId: businessOrg.id } })
  await prisma.account.create({ data: { name: "Inversiones Negocio", type: "investment", balance: 80000, organizationId: businessOrg.id } })
  const bCredit = await prisma.account.create({ data: { name: "Amex Oro Negocios", type: "credit", balance: -12500, organizationId: businessOrg.id } })

  const bCats = {
    ventas: (await prisma.category.create({ data: { name: "Ventas", type: "income", color: "#10b981", organizationId: businessOrg.id } })).id,
    servicios: (await prisma.category.create({ data: { name: "Servicios profesionales", type: "income", color: "#3b82f6", organizationId: businessOrg.id } })).id,
    consultoria: (await prisma.category.create({ data: { name: "Consultoría", type: "income", color: "#6366f1", organizationId: businessOrg.id } })).id,
    nomina: (await prisma.category.create({ data: { name: "Nómina", type: "expense", color: "#ef4444", organizationId: businessOrg.id } })).id,
    renta_oficina: (await prisma.category.create({ data: { name: "Renta oficina", type: "expense", color: "#dc2626", organizationId: businessOrg.id } })).id,
    software: (await prisma.category.create({ data: { name: "Software y suscripciones", type: "expense", color: "#8b5cf6", organizationId: businessOrg.id } })).id,
    marketing: (await prisma.category.create({ data: { name: "Marketing y Ads", type: "expense", color: "#f59e0b", organizationId: businessOrg.id } })).id,
    equipo: (await prisma.category.create({ data: { name: "Equipo y hardware", type: "expense", color: "#f97316", organizationId: businessOrg.id } })).id,
    impuestos: (await prisma.category.create({ data: { name: "Impuestos", type: "expense", color: "#94a3b8", organizationId: businessOrg.id } })).id,
    varios: (await prisma.category.create({ data: { name: "Gastos varios", type: "expense", color: "#6b7280", organizationId: businessOrg.id } })).id,
  }

  const bProject1 = await prisma.project.create({
    data: { name: "E-commerce Cliente A", description: "Plataforma e-commerce con pagos integrados", budget: 120000, organizationId: businessOrg.id },
  })
  await prisma.project.create({
    data: { name: "CRM Interno", description: "Desarrollo de CRM para gestión de clientes internos", budget: 80000, organizationId: businessOrg.id },
  })

  const businessTx = []
  for (const m of months) {
    businessTx.push(
      { type: "income", amount: 45000, description: "Servicios mensuales mantenimiento", accountId: bBank.id, categoryId: bCats.servicios, date: new Date(`${m}-05`) },
      { type: "income", amount: 25000 + Math.floor(Math.random() * 15000), description: "Proyecto consultoría", accountId: bBank.id, categoryId: bCats.consultoria, date: new Date(`${m}-15`) },
      { type: "income", amount: 15000 + Math.floor(Math.random() * 10000), description: "Ventas de producto", accountId: bBank.id, categoryId: bCats.ventas, date: new Date(`${m}-20`) },
      { type: "expense", amount: 18000, description: "Nómina empleados", accountId: bBank.id, categoryId: bCats.nomina, date: new Date(`${m}-01`) },
      { type: "expense", amount: 12000, description: "Nómina quincena 2", accountId: bBank.id, categoryId: bCats.nomina, date: new Date(`${m}-15`) },
      { type: "expense", amount: 15000, description: "Renta oficina mensual", accountId: bBank.id, categoryId: bCats.renta_oficina, date: new Date(`${m}-01`) },
      { type: "expense", amount: 3500, description: "Google Ads + Meta Ads", accountId: bBank.id, categoryId: bCats.marketing, date: new Date(`${m}-10`) },
      { type: "expense", amount: 2200, description: "AWS + Vercel + Notion", accountId: bBank.id, categoryId: bCats.software, date: new Date(`${m}-05`) },
      { type: "expense", amount: 800 + Math.floor(Math.random() * 500), description: "Papelería y varios", accountId: bCash.id, categoryId: bCats.varios, date: new Date(`${m}-12`) },
    )
  }
  businessTx.push(
    { type: "income", amount: 35000, description: "E-commerce fase 1 pago", accountId: bBank.id, categoryId: bCats.ventas, date: new Date("2026-02-10") },
    { type: "income", amount: 45000, description: "E-commerce fase 2 pago", accountId: bBank.id, categoryId: bCats.ventas, date: new Date("2026-05-15") },
    { type: "expense", amount: 18500, description: "Pago trimestral ISR", accountId: bBank.id, categoryId: bCats.impuestos, date: new Date("2026-04-17") },
    { type: "expense", amount: 8500, description: "IVA mensual", accountId: bBank.id, categoryId: bCats.impuestos, date: new Date("2026-06-17") },
    { type: "expense", amount: 24000, description: "MacBooks equipo dev", accountId: bBank.id, categoryId: bCats.equipo, date: new Date("2026-01-20") },
    { type: "expense", amount: 4500, description: "Monitor + periféricos", accountId: bCredit.id, categoryId: bCats.equipo, date: new Date("2026-03-05") },
  )

  for (const t of businessTx) {
    const projId = t.description?.toLowerCase().includes("e-commerce") ? bProject1.id : null
    await prisma.transaction.create({ data: { ...t, organizationId: businessOrg.id, projectId: projId } })
  }

  // Tasks
  await prisma.task.createMany({ data: [
    { title: "Revisar costos de AWS", status: "todo", priority: "high", organizationId: businessOrg.id },
    { title: "Llamar al contador para declaración trimestral", status: "in_progress", priority: "high", organizationId: businessOrg.id },
    { title: "Actualizar página de servicios", status: "in_progress", priority: "medium", organizationId: businessOrg.id },
    { title: "Entregar reporte mensual a cliente", status: "done", priority: "high", organizationId: businessOrg.id },
    { title: "Cotizar seguro de gastos médicos", status: "todo", priority: "low", organizationId: personalOrg.id },
    { title: "Planear vacaciones de verano", status: "todo", priority: "medium", organizationId: personalOrg.id },
  ]})

  // Notes
  await prisma.note.createMany({ data: [
    { title: "Ideas de inversión 2026", content: "1. Aumentar posición en CETES a 1 año\n2. Investigar ETFs del S&P 500\n3. Revisar FIBRAS para ingreso pasivo mensual", organizationId: personalOrg.id },
    { title: "Metas financieras", content: "• Fondo de emergencia: $60,000 (62% completado)\n• Enganche departamento: meta $200,000\n• Jubilación: empezar PPR este año", organizationId: personalOrg.id },
    { title: "Clientes potenciales Q3", content: "• Restaurante La Cabaña - necesitan sistema de reservas\n• Clínica Dental Sonrisa - modernizar su página\n• Tienda Online ModaMex - migrar de Shopify a custom", organizationId: businessOrg.id },
  ]})

  // Events with recurring plans
  const y = today.getFullYear()
  const m = today.getMonth() + 1
  await prisma.event.createMany({ data: [
    // Personal recurring
    { title: "Renta departamento", date: new Date(`${y}-${String(m).padStart(2, "0")}-01`), type: "bill", amount: 8500, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Internet + Teléfono", date: new Date(`${y}-${String(m).padStart(2, "0")}-15`), type: "bill", amount: 699, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Luz CFE", date: new Date(`${y}-${String(m).padStart(2, "0")}-20`), type: "bill", amount: 950, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Netflix + Spotify", date: new Date(`${y}-${String(m).padStart(2, "0")}-10`), type: "bill", amount: 350, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Gimnasio", date: new Date(`${y}-${String(m).padStart(2, "0")}-05`), type: "bill", amount: 800, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Salario quincena 1", date: new Date(`${y}-${String(m).padStart(2, "0")}-15`), type: "income", amount: 28000, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Salario quincena 2", date: new Date(`${y}-${String(m).padStart(2, "0")}-30`), type: "income", amount: 28000, isRecurring: true, recurringType: "monthly", organizationId: personalOrg.id },
    { title: "Cobro freelance landing page", date: new Date(`${y}-${String(m).padStart(2, "0")}-22`), type: "income", amount: 12000, organizationId: personalOrg.id },
    // Business recurring
    { title: "Nómina empleados", date: new Date(`${y}-${String(m).padStart(2, "0")}-01`), type: "bill", amount: 18000, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Nómina quincena 2", date: new Date(`${y}-${String(m).padStart(2, "0")}-15`), type: "bill", amount: 12000, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Renta oficina", date: new Date(`${y}-${String(m).padStart(2, "0")}-01`), type: "bill", amount: 15000, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Google Ads + Meta Ads", date: new Date(`${y}-${String(m).padStart(2, "0")}-10`), type: "bill", amount: 3500, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "AWS + Vercel + Notion", date: new Date(`${y}-${String(m).padStart(2, "0")}-05`), type: "bill", amount: 2200, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Declaración IVA mensual", date: new Date(`${y}-${String(m).padStart(2, "0")}-17`), type: "bill", amount: 8500, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Cobro mantenimiento clientes", date: new Date(`${y}-${String(m).padStart(2, "0")}-05`), type: "income", amount: 45000, isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
    { title: "Revisión trimestral contador", date: new Date(`${y}-${String(m).padStart(2, "0")}-25`), type: "reminder", isRecurring: true, recurringType: "monthly", organizationId: businessOrg.id },
  ]})

  // Crypto holdings
  await prisma.cryptoHolding.createMany({ data: [
    { symbol: "BTC", name: "Bitcoin", amount: 0.15, purchasePrice: 42000, organizationId: personalOrg.id },
    { symbol: "ETH", name: "Ethereum", amount: 2.5, purchasePrice: 2800, organizationId: personalOrg.id },
    { symbol: "SOL", name: "Solana", amount: 25, purchasePrice: 85, organizationId: personalOrg.id },
    { symbol: "BTC", name: "Bitcoin", amount: 0.5, purchasePrice: 38000, organizationId: businessOrg.id },
    { symbol: "USDT", name: "Tether", amount: 5000, purchasePrice: 1, organizationId: businessOrg.id },
  ]})

  await fixOpeningBalances()

  console.log("Seed complete!")
  console.log("User: admin@openfinancr.com / admin123")
  console.log("2 orgs: Personal (56k balance) + TechSolve MX (229k balance)")
  console.log(`${personalTx.length + businessTx.length} transactions, 4 projects, 6 tasks, 3 notes`)
}

main().catch(console.error).finally(() => prisma.$disconnect())
