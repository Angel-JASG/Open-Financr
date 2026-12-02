import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Wallet, CreditCard, Building2, Landmark, AlertTriangle, type LucideIcon } from "lucide-react"
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog"
import { PageHeader, EmptyState, Metric } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { getRates, convert, missingRateCurrencies } from "@/lib/fx"
import { getT } from "@/lib/i18n-server"
import type { MessageKey } from "@/lib/i18n"

const accountMeta: Record<string, { icon: LucideIcon; labelKey: MessageKey }> = {
  bank: { icon: Building2, labelKey: "accounts.type.bank" },
  cash: { icon: Wallet, labelKey: "accounts.type.cash" },
  credit: { icon: CreditCard, labelKey: "accounts.type.credit" },
  investment: { icon: Landmark, labelKey: "accounts.type.investment" },
}

export default async function AccountsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")

  const [accounts, rates] = await Promise.all([
    prisma.account.findMany({ where: { organizationId: user.activeOrgId } }),
    getRates(),
  ])
  const cur = user.activeOrg.currency
  const totalBalance = accounts.reduce((sum, a) => sum + convert(Number(a.balance), a.currency, cur, rates), 0)
  const missingCurrencies = missingRateCurrencies(rates, accounts.map((a) => a.currency)).filter((c) => c !== cur)
  const t = await getT()

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("accounts.title")}
        description={t("accounts.desc")}
        actions={<CreateAccountDialog />}
      />

      <section aria-label={t("accounts.total")} className="rounded-lg border border-line bg-surface p-5 shadow-card">
        <Metric
          label={t("accounts.total")}
          value={<CurrencyDisplay value={totalBalance} currency={cur} />}
        />
      </section>

      {missingCurrencies.length > 0 && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-sm text-muted">{t("fx.missing", { currencies: missingCurrencies.join(", ") })}</p>
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={Landmark}
            title={t("accounts.empty.title")}
            hint={t("accounts.empty.hint")}
            action={<CreateAccountDialog />}
          />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((a) => {
            const meta = accountMeta[a.type]
            const Icon = meta?.icon ?? Wallet
            const bal = Number(a.balance)
            return (
              <li key={a.id} className="rounded-lg border border-line bg-surface p-4 shadow-card transition-colors hover:border-muted">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-md bg-muted-faint text-muted">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="text-xs text-muted capitalize">{meta ? t(meta.labelKey) : a.type}</p>
                  </div>
                </div>
                <p className="tnum mt-3 text-xl font-semibold tracking-tight">
                  <CurrencyDisplay value={bal} currency={a.currency} tone={bal < 0 ? "expense" : "neutral"} />
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
