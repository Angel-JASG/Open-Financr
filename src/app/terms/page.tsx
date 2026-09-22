import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import { getT } from "@/lib/i18n-server"

const SECTIONS = [
  ["terms.s1.t", "terms.s1.b"],
  ["terms.s2.t", "terms.s2.b"],
  ["terms.s3.t", "terms.s3.b"],
  ["terms.s4.t", "terms.s4.b"],
  ["terms.s5.t", "terms.s5.b"],
  ["terms.s6.t", "terms.s6.b"],
] as const

export default async function TermsPage() {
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
        <h1 className="text-3xl font-bold mb-6">{t("terms.title")}</h1>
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
