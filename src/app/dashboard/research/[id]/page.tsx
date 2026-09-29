"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, FileDown, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import jsPDF from "jspdf"
import "jspdf-autotable"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/finance/primitives"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { CompanyOverview } from "@/components/research/company-overview"
import { CompanySettingsForm, EnvForm, SentimentForm, ThesisForm } from "@/components/research/company-forms"
import { FinancialsSection } from "@/components/research/financials-section"
import { ReviewsSection } from "@/components/research/reviews-section"
import { useT } from "@/components/i18n-provider"
import type { CompanyRow } from "@/lib/stocks/types"

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const t = useT()
  const id = params.id
  const [company, setCompany] = useState<CompanyRow | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    fetch(`/api/stocks/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setCompany)
  }, [id])

  useEffect(() => { load() }, [load])

  async function refresh() {
    setBusy(true)
    const res = await fetch(`/api/stocks/${id}/refresh`, { method: "POST" })
    setBusy(false)
    if (res.ok) { toast.success(t("research.refreshed")); load() }
    else toast.error(t("research.refreshError"))
  }

  function exportPdf() {
    if (!company) return
    const c = company
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text(`${c.ticker} — ${c.name}`, 14, 18)
    doc.setFontSize(11)
    doc.text(`Score: ${c.analysis.score ?? "—"} (${c.analysis.verdict})`, 14, 28)
    doc.text(`Price: ${c.price ?? "—"} ${c.currency}   P/E: ${c.peRatio?.toFixed(1) ?? "—"}   P/FCF: ${c.priceToFcf?.toFixed(1) ?? "—"}`, 14, 35)
    const rows = (c.financials ?? []).map((f) => [f.year, f.revenue, f.netIncome, f.fcf, f.debt, f.shares])
    ;(doc as unknown as { autoTable: (o: unknown) => void }).autoTable({
      head: [[t("research.fin.year"), t("research.fin.revenue"), t("research.fin.netIncome"), t("research.fin.fcf"), t("research.fin.debt"), t("research.fin.shares")]],
      body: rows,
      startY: 42,
    })
    let y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 50
    y += 8
    doc.text(`${t("research.thesis.title")}: ${c.thesis?.thesis ?? "—"}`, 14, y, { maxWidth: 180 })
    doc.save(`${c.ticker}_research.pdf`)
  }

  if (!company) {
    return <div className="h-40 animate-pulse rounded-lg bg-muted-faint" aria-busy="true" />
  }

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        title={`${company.ticker}${company.name ? ` · ${company.name}` : ""}`}
        description={company.sector || company.exchange || company.description}
        actions={
          <>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted hover:text-foreground" onClick={() => router.push("/dashboard/research")}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t("research.back")}
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted hover:text-foreground" onClick={exportPdf}>
              <FileDown className="h-3.5 w-3.5" aria-hidden /> {t("research.pdf")}
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted hover:text-foreground" onClick={refresh} disabled={busy}>
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} aria-hidden />
              {busy ? t("research.refreshing") : t("research.refresh")}
            </Button>
            <ConfirmDelete
              name={company.ticker}
              onConfirm={async () => {
                const res = await fetch(`/api/stocks/${company.id}`, { method: "DELETE" })
                if (res.ok) router.push("/dashboard/research")
                return res
              }}
            />
          </>
        }
      />

      <CompanyOverview company={company} />

      <Tabs defaultValue="financials">
        <TabsList>
          <TabsTrigger value="financials">{t("research.detail.financials")}</TabsTrigger>
          <TabsTrigger value="environment">{t("research.env.title")}</TabsTrigger>
          <TabsTrigger value="sentiment">{t("research.sent.title")}</TabsTrigger>
          <TabsTrigger value="thesis">{t("research.thesis.title")}</TabsTrigger>
          <TabsTrigger value="reviews">{t("research.review.title")}</TabsTrigger>
          <TabsTrigger value="company">{t("research.company.title")}</TabsTrigger>
        </TabsList>
        <TabsContent value="financials" className="mt-4">
          <FinancialsSection company={company} onSaved={load} />
        </TabsContent>
        <TabsContent value="environment" className="mt-4">
          <EnvForm company={company} onSaved={load} />
        </TabsContent>
        <TabsContent value="sentiment" className="mt-4">
          <SentimentForm company={company} onSaved={load} />
        </TabsContent>
        <TabsContent value="thesis" className="mt-4">
          <ThesisForm company={company} onSaved={load} />
        </TabsContent>
        <TabsContent value="reviews" className="mt-4">
          <ReviewsSection company={company} onSaved={load} />
        </TabsContent>
        <TabsContent value="company" className="mt-4">
          <CompanySettingsForm company={company} onSaved={load} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
