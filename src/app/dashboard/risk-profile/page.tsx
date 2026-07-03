"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function RiskProfilePage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([0, 0, 0, 0, 0])
  const [saving, setSaving] = useState(false)

  const questions = [
    { q: "¿Cuál es tu horizonte de inversión?", opts: ["Menos de 1 año", "1-3 años", "3-10 años", "Más de 10 años"] },
    { q: "Si tu inversión cae 20% en un mes, ¿qué haces?", opts: ["Vendo todo", "Vendo una parte", "No hago nada", "Compro más"] },
    { q: "¿Qué % de tus ingresos ahorras mensualmente?", opts: ["Menos del 5%", "5-15%", "15-30%", "Más del 30%"] },
    { q: "¿Tienes fondo de emergencia?", opts: ["No tengo", "Menos de 1 mes", "1-3 meses", "Más de 3 meses"] },
    { q: "¿Qué tan estable es tu ingreso?", opts: ["Muy inestable", "Variable", "Estable", "Muy estable + inversiones"] },
  ]

  function answer(val: number) {
    const next = [...answers]
    next[step] = val
    setAnswers(next)
    if (step < questions.length - 1) setStep(step + 1)
  }

  const total = answers.reduce((s, v) => s + v, 0)
  const max = (questions.length - 1) * 3
  const score = Math.round((total / max) * 100)

  let profile = "moderate"
  let profileLabel = "Moderado"
  let recommendation = ""
  if (score <= 35) { profile = "conservative"; profileLabel = "Conservador"; recommendation = "Enfócate en renta fija (CETES, bonos, SOFIPOS). Construye tu fondo de emergencia primero. Máximo 20% en renta variable." }
  else if (score <= 65) { profile = "moderate"; profileLabel = "Moderado"; recommendation = "Balance 50/50 entre renta fija y variable. Invierte en ETFs diversificados (S&P 500). Mantén 3-6 meses de fondo de emergencia." }
  else { profile = "aggressive"; profileLabel = "Arriesgado"; recommendation = "Puedes tener hasta 80% en renta variable (acciones, ETFs, crypto). Diversifica entre sectores. Mantén al menos 3 meses de fondo." }

  async function saveProfile() {
    setSaving(true)
    const res = await fetch("/api/org/settings", {
      method: "PUT",
      body: JSON.stringify({ riskProfile: profile }),
      headers: { "Content-Type": "application/json" },
    })
    setSaving(false)
    if (res.ok) { toast.success(`Perfil ${profileLabel} guardado`); router.refresh() }
    else toast.error("Error")
  }

  if (step < questions.length - 1 || answers[step] === 0) {
    return (
      <div className="max-w-xl mx-auto space-y-6 py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Perfil de Inversionista</h1>
          <p className="text-muted-foreground">Pregunta {step + 1} de {questions.length}</p>
        </div>
        <div className="w-full h-2 bg-muted rounded-full">
          <div className="h-2 bg-primary rounded-full transition-all" style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
        </div>
        <Card>
          <CardHeader><CardTitle className="text-lg">{questions[step].q}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {questions[step].opts.map((opt, i) => (
              <Button key={i} variant="outline" className="w-full justify-start text-left h-auto py-3" onClick={() => answer(i)}>
                {opt}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tu perfil: {profileLabel}</h1>
        <p className="text-muted-foreground">Score: {score}/100</p>
      </div>
      <Card className="border-2 border-primary">
        <CardHeader><CardTitle>Recomendación personalizada</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{recommendation}</p>
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button onClick={saveProfile} disabled={saving} className="flex-1">{saving ? "Guardando..." : "Guardar perfil"}</Button>
        <Button variant="outline" onClick={() => { setStep(0); setAnswers([0, 0, 0, 0, 0]) }}>Reiniciar</Button>
      </div>
    </div>
  )
}
