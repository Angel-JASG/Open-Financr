"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [show2FA, setShow2FA] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = new FormData(e.currentTarget)
    const res = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      twoFactorCode: form.get("twoFactorCode"),
      redirect: false,
    })

    setLoading(false)

    if (res?.error === "2fa_required") {
      setShow2FA(true)
      toast.info("Ingresa tu código 2FA")
    } else if (res?.error === "2fa_invalid") {
      toast.error("Código 2FA incorrecto")
    } else if (res?.error) {
      toast.error("Credenciales inválidas")
    } else {
      router.push("/dashboard")
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Open Financr" className="h-14 w-auto mx-auto" />
          <CardTitle className="text-2xl">Inicia sesión</CardTitle>
          <CardDescription>Ingresa a tu cuenta para continuar</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="w-full max-w-md p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" placeholder="tu@email.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" name="password" type="password" required />
            </div>
            {show2FA && (
              <div className="space-y-2">
                <Label htmlFor="twoFactorCode">Código 2FA</Label>
                <Input id="twoFactorCode" name="twoFactorCode" type="text" inputMode="numeric" maxLength={6} placeholder="6 dígitos (Vaultwarden)" autoFocus />
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Ingresando..." : "Iniciar sesión"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              ¿No tienes cuenta?{" "}
              <a href="/register" className="text-primary hover:underline">Regístrate</a>
            </p>
            <p className="text-xs text-muted-foreground text-center">
              <a href="/recovery" className="hover:underline">¿Olvidaste tu contraseña?</a>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
