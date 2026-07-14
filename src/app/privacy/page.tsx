import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"

export default function PrivacyPage() {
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
        <h1 className="text-3xl font-bold mb-6">Política de Privacidad</h1>
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
            <p className="font-medium text-foreground">1. Tus datos, tu servidor</p>
            <p>Open Financr está diseñado para ser self-hosted. Cuando hosteas tu propia instancia, tú controlas completamente dónde y cómo se almacenan tus datos. No tenemos acceso a tu base de datos ni a tu información financiera.</p>

            <p className="font-medium text-foreground">2. Qué datos recolectamos</p>
            <p>En una instancia self-hosted, el software solo almacena los datos que tú ingresas: transacciones, cuentas, metas, eventos y configuraciones. No recolectamos datos de uso, analytics ni telemetría de forma automática.</p>

            <p className="font-medium text-foreground">3. Conexiones externas</p>
            <p>El software puede conectarse a APIs externas (tipo de cambio, precios de crypto, bancos vía Open Banking) para obtener información. Estas solicitudes se hacen directamente desde tu servidor y no pasan por nosotros.</p>

            <p className="font-medium text-foreground">4. Seguridad</p>
            <p>Recomendamos encarecidamente usar HTTPS, contraseñas fuertes, y mantener tu instancia actualizada. Los tokens de bancos se almacenan encriptados. La seguridad de tu servidor es tu responsabilidad.</p>

            <p className="font-medium text-foreground">5. Retención y eliminación</p>
            <p>Puedes eliminar tu cuenta, organización y todos los datos asociados en cualquier momento desde la configuración. No conservamos copias de respaldo fuera de tu instancia.</p>

            <p className="font-medium text-foreground">6. Cambios a esta política</p>
            <p>Te notificaremos de cambios importantes a esta política mediante el repositorio de GitHub y las notas de release.</p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
