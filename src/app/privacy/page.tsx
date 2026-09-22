import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import { getT } from "@/lib/i18n-server"

const SECTIONS = [
  ["privacy.s1.t", "privacy.s1.b"],
  ["privacy.s2.t", "privacy.s2.b"],
  ["privacy.s3.t", "privacy.s3.b"],
  ["privacy.s4.t", "privacy.s4.b"],
  ["privacy.s5.t", "privacy.s5.b"],
  ["privacy.s6.t", "privacy.s6.b"],
] as const

export default async function PrivacyPage() {
  const t = await getT()
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {t("legal.back")}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold mb-6">{t("privacy.title")}</h1>
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
            {SECTIONS.map(([titleKey, bodyKey]) => (
              <div key={titleKey} className="space-y-1">
                <p className="font-medium text-foreground">{t(titleKey)}</p>
                <p>{t(bodyKey)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
