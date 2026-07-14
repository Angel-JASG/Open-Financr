"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { Wallet, Shield, TrendingUp, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface Props {
  netWorth: number
  assets: number
  liabilities: number
  emergencyFundMonths: number
  monthlyExpenses: number
  emergencyFundTarget: number
  healthScore: number
  currency: string
  riskProfile: string | null
  liquidAssets: number
}

function scoreColor(score: number): string {
  if (score >= 70) return "text-emerald-600"
  if (score >= 40) return "text-amber-600"
  return "text-red-600"
}

function scoreBg(score: number): string {
  if (score >= 70) return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
  if (score >= 40) return "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
  return "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
}

function scoreLabel(score: number): string {
  if (score >= 80) return "Excelente"
  if (score >= 65) return "Saludable"
  if (score >= 50) return "Estable"
  if (score >= 30) return "Atención"
  return "Crítico"
}

export function FinancialHealthCards({ netWorth, assets, liabilities, emergencyFundMonths, monthlyExpenses, emergencyFundTarget, healthScore, currency, riskProfile, liquidAssets }: Props) {
  const emergencyFundAmount = monthlyExpenses * emergencyFundTarget
  const currentEmergencyFund = liquidAssets
  const emergencyPercent = emergencyFundAmount > 0 ? Math.min(100, (currentEmergencyFund / emergencyFundAmount) * 100) : 0

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Patrimonio Neto</CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <p className={`text-2xl font-bold ${netWorth >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(netWorth, currency)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {formatCurrency(assets, currency)} activos · {formatCurrency(Math.abs(liabilities), currency)} pasivos
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Fondo de Emergencia</CardTitle>
          <Shield className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <p className={`text-2xl font-bold ${emergencyPercent >= 50 ? "text-emerald-600" : "text-red-600"}`}>
            {emergencyPercent.toFixed(0)}%
          </p>
          <div className="w-full h-2 bg-muted rounded-full mt-2">
            <div className={`h-2 rounded-full transition-all ${emergencyPercent >= 80 ? "bg-emerald-500" : emergencyPercent >= 40 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${emergencyPercent}%` }} />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {emergencyFundMonths.toFixed(1)} / {emergencyFundTarget} meses cubiertos
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Health Score</CardTitle>
          <TrendingUp className={`h-4 w-4 ${scoreColor(healthScore)}`} />
        </CardHeader>
        <CardContent>
          <p className={`text-2xl font-bold ${scoreColor(healthScore)}`}>{healthScore}/100</p>
          <Badge className={`mt-1 ${scoreBg(healthScore)}`}>{scoreLabel(healthScore)}</Badge>
          {riskProfile && <p className="text-xs text-muted-foreground mt-1">Perfil: {riskProfile === "conservative" ? "Conservador" : riskProfile === "moderate" ? "Moderado" : "Arriesgado"}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Flujo Mensual</CardTitle>
          <AlertTriangle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <p className={`text-2xl font-bold ${monthlyExpenses > 0 ? "text-emerald-600" : "text-muted-foreground"}`}>
            {formatCurrency(monthlyExpenses, currency)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Gasto mensual promedio</p>
        </CardContent>
      </Card>
    </div>
  )
}
