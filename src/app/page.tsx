import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Landmark, Shield, Globe, Lock, Code2, Heart,
  ArrowRight, CheckCircle2, BarChart3, Wallet, Target,
} from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-xs font-bold text-primary-foreground">OF</span>
            </div>
            <span className="font-semibold">Open Financr</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">Iniciar sesión</Link>
            <Link href="/register"><Button size="sm">Empezar</Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 py-20 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Tu dinero, tu control, <span className="text-primary">tu servidor</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Open Financr es un dashboard financiero open source para personas y negocios.
          Gestiona ingresos, gastos, metas e impuestos — sin depender de terceros.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/register"><Button size="lg" className="gap-2">Usar gratis <ArrowRight className="h-4 w-4" /></Button></Link>
          <a href="https://github.com" target="_blank" rel="noreferrer"><Button size="lg" variant="outline" className="gap-2"><Code2 className="h-4 w-4" /> GitHub</Button></a>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card><CardContent className="p-5 space-y-2">
            <Wallet className="h-5 w-5 text-primary" />
            <p className="font-medium">Multi-cuenta</p>
            <p className="text-sm text-muted-foreground">Bancos, efectivo, crédito, inversiones y crypto en un solo lugar.</p>
          </CardContent></Card>
          <Card><CardContent className="p-5 space-y-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            <p className="font-medium">Dashboard visual</p>
            <p className="text-sm text-muted-foreground">Patrimonio neto, health score, heatmaps y evolución mensual.</p>
          </CardContent></Card>
          <Card><CardContent className="p-5 space-y-2">
            <Target className="h-5 w-5 text-primary" />
            <p className="font-medium">Metas y presupuestos</p>
            <p className="text-sm text-muted-foreground">Define objetivos de ahorro y presupuestos por categoría.</p>
          </CardContent></Card>
          <Card><CardContent className="p-5 space-y-2">
            <Shield className="h-5 w-5 text-primary" />
            <p className="font-medium">Impuestos configurables</p>
            <p className="text-sm text-muted-foreground">Adapta el motor fiscal a cualquier país, no solo México.</p>
          </CardContent></Card>
          <Card><CardContent className="p-5 space-y-2">
            <Globe className="h-5 w-5 text-primary" />
            <p className="font-medium">Multi-país</p>
            <p className="text-sm text-muted-foreground">Soporta múltiples monedas, locales y zonas horarias.</p>
          </CardContent></Card>
          <Card><CardContent className="p-5 space-y-2">
            <Lock className="h-5 w-5 text-primary" />
            <p className="font-medium">Privacidad primero</p>
            <p className="text-sm text-muted-foreground">Self-hosted con Docker. Tus datos nunca salen de tu servidor.</p>
          </CardContent></Card>
        </div>
      </section>

      {/* Open source */}
      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center">
          <Code2 className="h-10 w-10 mx-auto text-primary mb-4" />
          <h2 className="text-2xl font-bold">100% Open Source</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
            Open Financr es software libre bajo licencia MIT. Puedes usarlo, modificarlo y hostearlo tú mismo sin costo.
            Si te resulta útil, considera apoyar el desarrollo.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <a href="https://github.com/sponsors" target="_blank" rel="noreferrer"><Button variant="outline" className="gap-2"><Heart className="h-4 w-4" /> Donar</Button></a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto max-w-5xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Open Financr. Open source bajo MIT.</p>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-foreground">Términos</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacidad</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
