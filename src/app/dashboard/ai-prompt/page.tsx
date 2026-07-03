"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Copy, Sparkles, Bot, FileText, Check } from "lucide-react"
import { toast } from "sonner"

type FinancialSnapshot = {
  org: { name: string; type: string; currency: string }
  accounts: { name: string; type: string; balance: number }[]
  income: number
  expenses: number
  netWorth: number
  liabilities: number
  savingsRate: number
  emergencyFundMonths: number
  healthScore: number
  riskProfile: string | null
  recentTransactions: { date: string; description: string; amount: number; type: string; category: string }[]
  upcomingPayments: { title: string; amount: number; date: string; type: string }[]
  budgets: { category: string; budget: number; actual: number }[]
  projects: { name: string; income: number; expenses: number; profit: number }[]
  cryptoHoldings: { name: string; symbol: string; amount: number; value: number }[]
}

const PROMPT_TEMPLATES = [
  {
    id: "plan",
    label: "Plan financiero",
    question: "Con base en mis finanzas actuales, ¿qué plan de 3 pasos me recomiendas para mejorar mi salud financiera en los próximos 6 meses?",
  },
  {
    id: "invest",
    label: "Estrategia de inversión",
    question: "Dado mi perfil de riesgo y situación actual, ¿qué estrategia de inversión me recomiendas? ¿Qué % en renta fija vs variable?",
  },
  {
    id: "debt",
    label: "Pago de deudas",
    question: "Analiza mis deudas y gastos. ¿Cuál es el plan más eficiente para pagar mis deudas? ¿Bola de nieve o avalancha?",
  },
  {
    id: "tax",
    label: "Optimización fiscal",
    question: "Basado en mis ingresos y gastos, ¿qué estrategias de optimización fiscal me recomiendas? ¿Qué gastos puedo deducir?",
  },
  {
    id: "business",
    label: "Análisis de negocio",
    question: "Analiza la rentabilidad de mis proyectos. ¿Cuál es el más rentable? ¿Qué proyecto debería priorizar o cancelar?",
  },
  {
    id: "custom",
    label: "Pregunta libre",
    question: "",
  },
]

export default function AIPromptPage() {
  const [data, setData] = useState<FinancialSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState("plan")
  const [customQuestion, setCustomQuestion] = useState("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch("/api/transactions").then((r) => r.json()),
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/crypto").then((r) => r.json()),
      fetch("/api/events").then((r) => r.json()),
      fetch("/api/budgets").then((r) => r.json()),
      fetch("/api/organizations").then((r) => r.json()),
    ])
      .then(async ([tx, accounts, crypto, events, budgets, org]) => {
        const income = tx.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0)
        const expenses = tx.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0)
        const assets = accounts.filter((a: any) => a.type !== "credit" || Number(a.balance) > 0).reduce((s: number, a: any) => s + Number(a.balance), 0)
        const liabs = Math.abs(accounts.filter((a: any) => a.type === "credit" && Number(a.balance) < 0).reduce((s: number, a: any) => s + Number(a.balance), 0))
        const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0
        const liquid = accounts.filter((a: any) => ["bank", "cash"].includes(a.type)).reduce((s: number, a: any) => s + Number(a.balance), 0)
        const monthlyExp = expenses / Math.max(1, new Set(tx.map((t: any) => t.date?.slice(0, 7))).size)
        const emFund = monthlyExp > 0 ? liquid / monthlyExp : 0

        // Projects profitability
        const projectMap: Record<string, { income: number; expenses: number }> = {}
        for (const t of tx) {
          if (t.project?.name) {
            if (!projectMap[t.project.name]) projectMap[t.project.name] = { income: 0, expenses: 0 }
            if (t.type === "income") projectMap[t.project.name].income += Number(t.amount)
            else projectMap[t.project.name].expenses += Number(t.amount)
          }
        }

        setData({
          org: org.active || { name: "Mi Organización", type: "personal", currency: "MXN" },
          accounts: accounts.map((a: any) => ({ name: a.name, type: a.type, balance: Number(a.balance) })),
          income, expenses,
          netWorth: assets - liabs,
          liabilities: liabs,
          savingsRate,
          emergencyFundMonths: emFund,
          healthScore: Math.min(100, Math.round(Math.min(40, (emFund / 3) * 40) + Math.max(0, 20 - Math.min(20, (liabs / Math.max(1, income / 12)) * 20)) + Math.min(25, Math.max(0, savingsRate) * 1.25) + (assets > liabs ? 15 : 0))),
          riskProfile: org.active?.riskProfile || null,
          recentTransactions: tx.slice(0, 10).map((t: any) => ({ date: t.date, description: t.description || "", amount: Number(t.amount), type: t.type, category: t.category?.name || "Sin categoría" })),
          upcomingPayments: events.slice(0, 8).map((e: any) => ({ title: e.title, amount: Number(e.amount || 0), date: e.date, type: e.type })),
          budgets: budgets.map((b: any) => ({ category: b.category?.name || "General", budget: Number(b.amount), actual: Number(b.actual || 0) })),
          projects: Object.entries(projectMap).map(([name, d]) => ({ name, income: d.income, expenses: d.expenses, profit: d.income - d.expenses })),
          cryptoHoldings: crypto.map((c: any) => ({ name: c.name, symbol: c.symbol, amount: Number(c.amount), value: Number(c.amount) * Number(c.purchasePrice) })),
        })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  function generatePrompt(): string {
    if (!data) return ""

    const template = PROMPT_TEMPLATES.find((t) => t.id === selectedTemplate)
    const question = selectedTemplate === "custom" ? customQuestion : template?.question || ""

    const snapshot = `📊 RESUMEN FINANCIERO
═══════════════════
Organización: ${data.org.name} (${data.org.type === "business" ? "Empresa" : "Personal"})
Moneda: ${data.org.currency}

💵 CUENTAS (${data.accounts.length}):
${data.accounts.map((a) => `  • ${a.name} (${a.type}): ${formatCurrency(a.balance)}`).join("\n")}

📈 MÉTRICAS CLAVE:
  • Ingresos totales: ${formatCurrency(data.income)}
  • Gastos totales: ${formatCurrency(data.expenses)}
  • Patrimonio neto: ${formatCurrency(data.netWorth)}
  • Deudas totales: ${formatCurrency(data.liabilities)}
  • Tasa de ahorro: ${data.savingsRate.toFixed(1)}%
  • Fondo de emergencia: ${data.emergencyFundMonths.toFixed(1)} meses
  • Health Score: ${data.healthScore}/100
  • Perfil de riesgo: ${data.riskProfile === "conservative" ? "Conservador" : data.riskProfile === "moderate" ? "Moderado" : data.riskProfile === "aggressive" ? "Arriesgado" : "No definido"}

${data.projects.length > 0 ? `📁 PROYECTOS:\n${data.projects.map((p) => `  • ${p.name}: Ingresos ${formatCurrency(p.income)} | Gastos ${formatCurrency(p.expenses)} | Rentabilidad ${formatCurrency(p.profit)}`).join("\n")}\n` : ""}
${data.cryptoHoldings.length > 0 ? `🪙 CRYPTO:\n${data.cryptoHoldings.map((c) => `  • ${c.name} (${c.symbol}): ${c.amount} unidades, valor aprox ${formatCurrency(c.value, "USD")}`).join("\n")}\n` : ""}
${data.budgets.length > 0 ? `🎯 PRESUPUESTOS:\n${data.budgets.map((b) => `  • ${b.category}: ${formatCurrency(b.actual)} / ${formatCurrency(b.budget)} (${((b.actual / b.budget) * 100).toFixed(0)}%)`).join("\n")}\n` : ""}
📋 ÚLTIMAS TRANSACCIONES:
${data.recentTransactions.map((t) => `  • ${formatDate(t.date)} | ${t.type === "income" ? "+" : "-"}${formatCurrency(t.amount)} | ${t.description} (${t.category})`).join("\n")}

${data.upcomingPayments.length > 0 ? `📅 PRÓXIMOS PAGOS:\n${data.upcomingPayments.map((p) => `  • ${formatDate(p.date)} | ${p.title}: ${formatCurrency(p.amount)}`).join("\n")}\n` : ""}
${question ? `❓ PREGUNTA:\n${question}` : ""}`

    return snapshot
  }

  const prompt = generatePrompt()

  function copyPrompt() {
    navigator.clipboard.writeText(prompt)
    setCopied(true)
    toast.success("Prompt copiado al portapapeles")
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-96" /></div>
  if (!data) return <Card><CardContent className="py-12 text-center text-muted-foreground">Error al cargar datos</CardContent></Card>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prompt para IA</h1>
          <p className="text-muted-foreground">Genera un prompt con todos tus datos financieros para ChatGPT, Claude o cualquier IA</p>
        </div>
        <Button onClick={copyPrompt} variant={copied ? "outline" : "default"} className="gap-2">
          {copied ? <><Check className="h-4 w-4" />Copiado</> : <><Copy className="h-4 w-4" />Copiar prompt</>}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Sparkles className="h-4 w-4" />Tipo de consulta</CardTitle>
            <CardDescription>Elige qué quieres preguntarle a la IA</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {PROMPT_TEMPLATES.map((t) => (
              <Button
                key={t.id}
                variant={selectedTemplate === t.id ? "default" : "ghost"}
                className="w-full justify-start text-left h-auto py-2"
                onClick={() => setSelectedTemplate(t.id)}
              >
                <div>
                  <p className="text-sm font-medium">{t.label}</p>
                  {t.question && <p className="text-[11px] text-muted-foreground truncate">{t.question.slice(0, 60)}...</p>}
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm"><Bot className="h-4 w-4" />Prompt generado</CardTitle>
              <CardDescription>Copia este texto y pégalo en ChatGPT, Claude, o tu IA favorita</CardDescription>
            </div>
            <Badge variant="outline" className="gap-1">
              <FileText className="h-3 w-3" />
              {prompt.length.toLocaleString()} chars
            </Badge>
          </CardHeader>
          <CardContent>
            {selectedTemplate === "custom" && (
              <textarea
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm mb-4 min-h-[80px] resize-y"
                placeholder="Escribe tu pregunta personalizada..."
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
              />
            )}
            <pre className="whitespace-pre-wrap text-xs bg-muted rounded-lg p-4 max-h-[500px] overflow-y-auto font-mono leading-relaxed">
              {prompt}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
