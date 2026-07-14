import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { AcceptButton } from "./accept-button"

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const session = await auth()

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { organization: true },
  })

  if (!invitation || new Date(invitation.expiresAt) < new Date()) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader><CardTitle>Invitación inválida</CardTitle></CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">Esta invitación ha expirado o no existe.</p>
            <Link href="/login"><Button className="w-full">Ir al inicio</Button></Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!session?.user?.id) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader><CardTitle>Te han invitado a {invitation.organization.name}</CardTitle></CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">Inicia sesión o crea una cuenta para unirte a esta organización.</p>
            <div className="flex gap-2">
              <Link href={`/login?callbackUrl=/invite/${token}`} className="flex-1"><Button className="w-full">Iniciar sesión</Button></Link>
              <Link href={`/register?callbackUrl=/invite/${token}`} className="flex-1"><Button variant="outline" className="w-full">Registrarme</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Unirse a {invitation.organization.name}</CardTitle></CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground">Has sido invitado como <strong>{invitation.role}</strong> a esta organización.</p>
          <AcceptButton token={token} />
        </CardContent>
      </Card>
    </div>
  )
}
