"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Lightbulb, TrendingUp, AlertTriangle, PiggyBank, Wallet, ArrowRight } from "lucide-react"
import Link from "next/link"

interface Tip {
  title: string
  message: string
  severity: "positive" | "warning" | "danger" | "tip"
  link?: string
  linkText?: string
}

const severityStyles = {
  positive: "border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-800",
  warning: "border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800",
  danger: "border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800",
  tip: "border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800",
}

const severityIcons = {
  positive: <TrendingUp className="h-4 w-4 text-emerald-600" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-600" />,
  danger: <AlertTriangle className="h-4 w-4 text-red-600" />,
  tip: <Lightbulb className="h-4 w-4 text-blue-600" />,
}

const severityBadges = {
  positive: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-700",
  danger: "bg-red-100 text-red-700",
  tip: "bg-blue-100 text-blue-700",
}

function generateTips(data: {
  emergencyFundMonths: number
  emergencyFundTarget: number
  monthlyExpenses: number
  liquidAssets: number
  income: number
  expenses: number
  netWorth: number
  liabilities: number
  hasCrypto: boolean
  hasInvestments: boolean
  hasBudget: boolean
  healthScore: number
  riskProfile: string | null
  currency: string
}): Tip[] {
  const tips: Tip[] = []
  const fmt = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: data.currency }).format(n)
  const savingsRate = data.income > 0 ? ((data.income - data.expenses) / data.income) * 100 : 0
  const debtRatio = data.income > 0 ? (data.liabilities / (data.income / 12)) * 100 : 0

  // Emergency fund
  if (data.emergencyFundMonths < 3 && data.monthlyExpenses > 0) {
    tips.push({
      title: "Construye tu fondo de emergencia",
      message: `Solo tienes ${data.emergencyFundMonths.toFixed(1)} de ${data.emergencyFundTarget} meses cubiertos. Te faltan ${fmt(data.monthlyExpenses * (data.emergencyFundTarget - data.emergencyFundMonths))} para estar protegido. Prioriza esto antes de invertir.`,
      severity: data.emergencyFundMonths < 1 ? "danger" : "warning",
      link: "/dashboard/settings",
      linkText: "Configurar meta",
    })
  } else if (data.emergencyFundMonths >= 6) {
    tips.push({
      title: "Fondo de emergencia sólido",
      message: `Excelente: tienes ${data.emergencyFundMonths.toFixed(1)} meses cubiertos. Es hora de poner ese excedente a trabajar en inversiones.`,
      severity: "positive",
      link: "/dashboard/simulator",
      linkText: "Simular inversiones",
    })
  }

  // Savings rate
  if (savingsRate < 10 && data.income > 0) {
    tips.push({
      title: "Aumenta tu tasa de ahorro",
      message: `Solo ahorras el ${savingsRate.toFixed(1)}% de tus ingresos. Intenta llegar al 15-20%. Revisa tus gastos de suscripciones y entretenimiento.`,
      severity: "warning",
      link: "/dashboard/transactions",
      linkText: "Revisar gastos",
    })
  } else if (savingsRate >= 20) {
    tips.push({
      title: "Gran tasa de ahorro",
      message: `Ahorras el ${savingsRate.toFixed(1)}% de tus ingresos. ¡Excelente disciplina! Considera invertir ese excedente para que crezca.`,
      severity: "positive",
      link: "/dashboard/crypto",
      linkText: "Ver opciones",
    })
  }

  // Debt ratio
  if (debtRatio > 30 && data.liabilities > 0) {
    tips.push({
      title: "Alerta de endeudamiento",
      message: `Tu deuda representa el ${debtRatio.toFixed(0)}% de tu ingreso mensual. Prioriza pagar las deudas con mayor tasa de interés (método avalancha).`,
      severity: debtRatio > 60 ? "danger" : "warning",
      link: "/dashboard/simulator",
      linkText: "Plan de pago",
    })
  }

  // Investments
  if (!data.hasCrypto && !data.hasInvestments && data.netWorth > 10000) {
    tips.push({
      title: "Diversifica con inversiones",
      message: "Todo tu dinero está en efectivo o banco. La inflación lo devalúa ~3-5% al año. Empieza con CETES o un ETF del S&P 500.",
      severity: "tip",
      link: "/dashboard/crypto",
      linkText: "Empezar a invertir",
    })
  }

  // Risk profile
  if (!data.riskProfile && data.netWorth > 20000) {
    tips.push({
      title: "Define tu perfil de riesgo",
      message: "No tienes un perfil de inversionista definido. Haz el cuestionario para saber qué tipo de inversiones son adecuadas para ti.",
      severity: "tip",
      link: "/dashboard/risk-profile",
      linkText: "Hacer cuestionario",
    })
  }

  // Budget
  if (!data.hasBudget && data.expenses > 0) {
    tips.push({
      title: "Crea un presupuesto",
      message: "Sin presupuesto es fácil gastar de más. Define límites por categoría para tener control real de tus finanzas.",
      severity: "tip",
      link: "/dashboard/budgets",
      linkText: "Crear presupuesto",
    })
  }

  // Health score
  if (data.healthScore < 40) {
    tips.push({
      title: "Tu salud financiera necesita atención",
      message: `Tu score es ${data.healthScore}/100. Enfócate en: fondo de emergencia, reducir deudas, y aumentar tu tasa de ahorro.`,
      severity: "danger",
      link: "/dashboard/settings",
      linkText: "Mejorar",
    })
  } else if (data.healthScore >= 70) {
    tips.push({
      title: "Excelente salud financiera",
      message: `Tu score de ${data.healthScore}/100 es muy bueno. Sigue así. Considera optimizar impuestos y planear tu retiro.`,
      severity: "positive",
      link: "/dashboard/simulator",
      linkText: "Planear futuro",
    })
  }

  // General tip (always show one)
  if (tips.length < 2) {
    tips.push({
      title: "Revisa tus planes recurrentes",
      message: "Asegúrate de marcar como pagados los gastos recurrentes. Así mantienes tu calendario al día y evitas sorpresas.",
      severity: "tip",
      link: "/dashboard/calendar",
      linkText: "Ir al calendario",
    })
  }

  return tips.slice(0, 4)
}

interface Props {
  data: {
    emergencyFundMonths: number
    emergencyFundTarget: number
    monthlyExpenses: number
    liquidAssets: number
    income: number
    expenses: number
    netWorth: number
    liabilities: number
    hasCrypto: boolean
    hasInvestments: boolean
    hasBudget: boolean
    healthScore: number
    riskProfile: string | null
    currency: string
  }
}

export function SmartTips({ data }: Props) {
  const tips = generateTips(data)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Lightbulb className="h-4 w-4" />
          Consejos inteligentes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {tips.map((tip, i) => (
          <div key={i} className={`rounded-lg border p-3 ${severityStyles[tip.severity]}`}>
            <div className="flex items-start gap-2">
              {severityIcons[tip.severity]}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-semibold">{tip.title}</p>
                  <Badge className={`text-[10px] px-1 py-0 ${severityBadges[tip.severity]}`}>
                    {tip.severity === "positive" ? "Bien" : tip.severity === "warning" ? "Atención" : tip.severity === "danger" ? "Urgente" : "Tip"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{tip.message}</p>
                {tip.link && (
                  <Link href={tip.link} className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-2">
                    {tip.linkText || "Ir"} <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
