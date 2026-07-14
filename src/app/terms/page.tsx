import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Volver
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold mb-6">Términos de Servicio</h1>
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
            <p className="font-medium text-foreground">1. Naturaleza del servicio</p>
            <p>Open Financr es un software de código abierto proporcionado "tal cual" (as-is). No ofrecemos garantías de ningún tipo, expresas o implícitas, incluyendo pero no limitado a garantías de comerciabilidad, idoneidad para un propósito particular o no infracción.</p>

            <p className="font-medium text-foreground">2. Responsabilidad del usuario</p>
            <p>Eres responsable de la seguridad de tu instancia, incluyendo contraseñas, tokens de acceso bancario y backups de tu base de datos. No nos hacemos responsables por pérdida de datos derivada de mal configuración, ataques o fallos de infraestructura bajo tu control.</p>

            <p className="font-medium text-foreground">3. Datos financieros</p>
            <p>Open Financr no proporciona asesoría financiera, fiscal o legal. Los cálculos de impuestos son estimaciones basadas en la configuración que tú proporciones. Consulta a un profesional antes de tomar decisiones fiscales o de inversión.</p>

            <p className="font-medium text-foreground">4. Conexiones bancarias</p>
            <p>Las integraciones con bancos dependen de terceros (Belvo, Plaid, etc.) y están sujetas a sus términos. No almacenamos credenciales bancarias en texto plano; los tokens se encriptan en tu base de datos.</p>

            <p className="font-medium text-foreground">5. Modificaciones</p>
            <p>Podemos actualizar estos términos en cualquier momento. El uso continuo del software después de los cambios constituye aceptación de los nuevos términos.</p>

            <p className="font-medium text-foreground">6. Licencia</p>
            <p>Open Financr se distribuye bajo la licencia MIT. Puedes usar, copiar, modificar, fusionar, publicar, distribuir, sublicenciar y/o vender copias del software, siempre y cuando incluyas el aviso de copyright original.</p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
