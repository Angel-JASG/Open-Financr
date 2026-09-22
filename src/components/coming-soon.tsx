"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Construction } from "lucide-react"
import { useT } from "@/components/i18n-provider"

interface Props {
  title: string
  description?: string
}

export function ComingSoon({ title, description }: Props) {
  const t = useT()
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
            <p className="text-lg font-medium">{t("cs.soon")}</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              {t("cs.hint")}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
