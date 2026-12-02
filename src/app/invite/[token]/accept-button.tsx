"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export function AcceptButton({ token }: { token: string }) {
  const router = useRouter()

  async function handleAccept() {
    const res = await fetch("/api/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
      headers: { "Content-Type": "application/json" },
    })
    if (res.ok) {
      router.push("/dashboard")
      router.refresh()
    } else {
      alert("Error al aceptar la invitación")
    }
  }

  return <Button onClick={handleAccept} className="w-full">Aceptar invitación</Button>
}
