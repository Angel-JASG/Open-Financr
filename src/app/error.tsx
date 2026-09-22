"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle } from "lucide-react"

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="text-lg font-semibold tracking-tight">Algo salió mal</h1>
      <p className="max-w-sm text-sm text-muted">
        Ocurrió un error inesperado. Puedes intentar de nuevo; si persiste, revisa los logs del servidor.
      </p>
      <Button onClick={reset} className="mt-1">Reintentar</Button>
    </div>
  )
}
