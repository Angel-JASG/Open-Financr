"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Construction } from "lucide-react"

interface Props {
  title: string
  description?: string
}

export function ComingSoon({ title, description }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      <Card>
        <CardContent className="py-16 text-center space-y-4">
          <Construction className="h-12 w-12 mx-auto text-muted-foreground" />
          <div>
            <p className="text-lg font-medium">Próximamente</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Estamos trabajando en esta funcionalidad. Vuelve pronto para ver las novedades.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}