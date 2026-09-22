import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Landmark, ShieldCheck, Globe2, Lock, Code2, Heart,
  ArrowRight, Wallet, BarChart3, Target,
} from "lucide-react"
import { getT } from "@/lib/i18n-server"

const featureIcons = [Wallet, BarChart3, Target, ShieldCheck, Globe2, Lock]
const featureKeys = [
  ["landing.features.1.title", "landing.features.1.desc"],
  ["landing.features.2.title", "landing.features.2.desc"],
  ["landing.features.3.title", "landing.features.3.desc"],
  ["landing.features.4.title", "landing.features.4.desc"],
  ["landing.features.5.title", "landing.features.5.desc"],
  ["landing.features.6.title", "landing.features.6.desc"],
] as const

export default async function LandingPage() {
  const t = await getT()
  const features = featureKeys.map(([title, desc], i) => ({
    icon: featureIcons[i],
    title: t(title),
    desc: t(desc),
  }))

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-soft">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Open Financr" className="h-8 w-auto" />
            <span className="text-[15px] font-semibold tracking-tight">Open Financr</span>
          </div>
          <nav aria-label="Access" className="flex items-center gap-2">
            <Link href="/login" className="rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-hover hover:text-foreground">
              {t("landing.signIn")}
            </Link>
            <Link href="/register">
              <Button size="sm">{t("landing.start")}</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pt-20 pb-14 text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
            <Landmark className="h-3.5 w-3.5 text-primary" aria-hidden />
            {t("landing.badge")}
          </p>
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {t("landing.titleA")}<span className="text-primary">{t("landing.titleB")}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-muted">
            {t("landing.subtitle")}
          </p>
          <div className="mt-8 flex justify-center gap-2.5">
            <Link href="/register">
              <Button size="lg" className="gap-1.5">{t("landing.cta.start")} <ArrowRight className="h-4 w-4" aria-hidden /></Button>
            </Link>
            <a href="https://git.alpyr.net/Alpyr/Open-Financr" target="_blank" rel="noreferrer">
              <Button size="lg" variant="outline" className="gap-1.5"><Code2 className="h-4 w-4" aria-hidden /> {t("landing.cta.source")}</Button>
            </a>
          </div>
        </section>

        <section aria-label={t("landing.badge")} className="mx-auto max-w-3xl px-4 pb-16">
          <dl className="divide-y divide-soft border-y border-soft">
            {features.map((f) => (
              <div key={f.title} className="flex items-start gap-3.5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <f.icon className="h-4.5 w-4.5" aria-hidden />
                </span>
                <div>
                  <dt className="text-[15px] font-medium">{f.title}</dt>
                  <dd className="mt-0.5 text-sm text-muted">{f.desc}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-soft bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-14 text-center">
            <Code2 className="mx-auto mb-3 h-8 w-8 text-primary" aria-hidden />
            <h2 className="text-xl font-semibold tracking-tight">{t("landing.oss.title")}</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
              {t("landing.oss.desc")}
            </p>
            <div className="mt-5">
              <a href="https://git.alpyr.net/Alpyr/Open-Financr" target="_blank" rel="noreferrer">
                <Button variant="outline" className="gap-1.5"><Heart className="h-4 w-4" aria-hidden /> {t("landing.oss.support")}</Button>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-soft">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-[13px] text-muted sm:flex-row">
          <p>{t("landing.footer.license", { year: new Date().getFullYear() })}</p>
          <div className="flex gap-4">
            <Link href="/terms" className="transition-colors hover:text-foreground">{t("landing.footer.terms")}</Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">{t("landing.footer.privacy")}</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
