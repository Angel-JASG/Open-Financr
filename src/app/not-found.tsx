import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SearchX } from "lucide-react"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted-faint text-muted">
        <SearchX className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="text-lg font-semibold tracking-tight">Página no encontrada</h1>
      <p className="max-w-sm text-sm text-muted">La página que buscas no existe o fue movida.</p>
      <Link href="/dashboard" className="mt-1">
        <Button>Ir al dashboard</Button>
      </Link>
    </div>
  )
}
