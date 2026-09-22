"use client"

import { useT } from "@/components/i18n-provider"

/** Shared auth shell: logo + panel + footer. Login/register/recovery live here. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  const t = useT()
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-14 w-full max-w-md items-center gap-2 px-4 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Open Financr" className="h-8 w-auto" />
        <span className="text-[15px] font-semibold tracking-tight">Open Financr</span>
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md animate-rise rounded-xl border border-line bg-surface p-6 shadow-card sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
          <div className="mt-5">{children}</div>
          {footer && <div className="mt-5 border-t border-soft pt-4 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
      <footer className="pb-6 text-center text-xs text-muted">
        {t("auth.footer")}
      </footer>
    </div>
  )
}
