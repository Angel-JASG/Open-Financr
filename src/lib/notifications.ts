import { prisma } from "./prisma"

export async function generateNotifications(userId: string, orgId: string) {
  const now = new Date()

  // 1. Overdue events
  const overdueEvents = await prisma.event.findMany({
    where: { organizationId: orgId, status: "pending", date: { lt: now } },
  })
  for (const event of overdueEvents) {
    await ensureNotification(userId, "overdue_event", event.id, {
      title: "Pago vencido",
      message: `${event.title} — ${event.amount ? `$${event.amount}` : "monto no definido"}`,
      link: "/dashboard/calendar",
      type: "warning",
    })
  }

  // 2. Goals nearing deadline
  const goals = await prisma.goal.findMany({
    where: { organizationId: orgId, deadline: { not: null, lt: new Date(now.getTime() + 30 * 86400000) } },
  })
  for (const goal of goals) {
    const progress = Number(goal.targetAmount) > 0 ? (Number(goal.currentAmount) / Number(goal.targetAmount)) * 100 : 0
    if (progress < 100) {
      await ensureNotification(userId, "goal_deadline", goal.id, {
        title: "Meta próxima a vencer",
        message: `${goal.name} — ${progress.toFixed(0)}% completado`,
        link: "/dashboard/goals",
        type: "warning",
      })
    }
  }

  // 3. Low emergency fund (check monthly)
  const lastMonth = new Date(now.getTime() - 30 * 86400000)
  const existingEmergency = await prisma.notification.findFirst({
    where: { userId, title: "Fondo de emergencia bajo", createdAt: { gt: lastMonth } },
  })
  if (!existingEmergency) {
    const org = await prisma.organization.findUnique({ where: { id: orgId } })
    if (org) {
      const accounts = await prisma.account.findMany({ where: { organizationId: orgId, type: { in: ["bank", "cash"] } } })
      const liquid = accounts.reduce((s, a) => s + Number(a.balance), 0)
      const txs = await prisma.transaction.findMany({
        where: { organizationId: orgId, type: "expense", date: { gte: new Date(now.getFullYear(), now.getMonth() - 3, 1) } },
      })
      const monthlyExp = txs.reduce((s, t) => s + Number(t.amount), 0) / 3
      const months = monthlyExp > 0 ? liquid / monthlyExp : 999
      if (months < org.emergencyFundMonths) {
        await prisma.notification.create({
          data: {
            userId,
            title: "Fondo de emergencia bajo",
            message: `Tienes ${months.toFixed(1)} meses cubiertos. Meta: ${org.emergencyFundMonths}`,
            link: "/dashboard/accounts",
            type: "warning",
          },
        })
      }
    }
  }
}

async function ensureNotification(
  userId: string,
  type: string,
  entityId: string,
  data: { title: string; message: string; link: string; type: string }
) {
  const existing = await prisma.notification.findFirst({
    where: { userId, title: data.title, message: data.message, read: false },
  })
  if (!existing) {
    await prisma.notification.create({
      data: { userId, ...data },
    })
  }
}
