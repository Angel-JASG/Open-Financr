"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"

export default function RecoveryPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/auth/recovery", {
      method: "POST",
      body: JSON.stringify({
        email: form.get("email"),
        code: (form.get("code") as string).toUpperCase(),
        newPassword: form.get("newPassword"),
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) {
      setDone(true)
      toast.success("Contraseña cambiada. Ya puedes iniciar sesión.")
    } else {
      const data = await res.json()
      toast.error(data.error || "Error")
    }
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Contraseña restablecida</CardTitle>
            <CardDescription>Tu contraseña ha sido cambiada exitosamente.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button className="w-full" onClick={() => router.push("/login")}>Ir al login</Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Recuperar cuenta</CardTitle>
          <CardDescription>Ingresa tu email, código de recuperación y nueva contraseña</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="w-full max-w-md p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="tu@email.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">Código de recuperación</Label>
              <Input id="code" name="code" required placeholder="ABCD1234" maxLength={8} />
              <p className="text-xs text-muted-foreground">El código de 8 caracteres que recibiste al crear tu cuenta.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nueva contraseña</Label>
              <Input id="newPassword" name="newPassword" type="password" required minLength={6} />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Procesando..." : "Cambiar contraseña"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              <a href="/login" className="text-primary hover:underline">Volver al login</a>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
