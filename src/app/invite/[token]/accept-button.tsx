"use client"

import { Button } from "@/components/ui/button"

export function AcceptButton({ token }: { token: string }) {
  async function handleAccept() {
    const res = await fetch("/api/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
      headers: { "Content-Type": "application/json" },
    })
    if (res.ok) {
      window.location.href = "/dashboard"
    } else {
      alert("Error al aceptar la invitación")
    }
  }

  return <Button onClick={handleAccept} className="w-full">Aceptar invitación</Button>
}
