"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { parseCsv, parseAmount, parseDateValue } from "@/lib/csv"
import { useT } from "@/components/i18n-provider"
import { Upload } from "lucide-react"
import { toast } from "sonner"

const NONE = -1

function guess(headers: string[], words: string[]) {
  return headers.findIndex((h) => words.some((w) => h.toLowerCase().includes(w)))
}

export function ImportCsvDialog({ accounts }: { accounts: { id: string; name: string }[] }) {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<string[][]>([])
  const [fileName, setFileName] = useState("")
  const [map, setMap] = useState({ date: 0, amount: 1, description: 2 })
  const [mode, setMode] = useState<"auto" | "income" | "expense">("auto")

  const headers = rows[0] ?? []
  const body = rows.slice(1)

  const parsed = useMemo(
    () =>
      body.map((r) => {
        const date = parseDateValue(r[map.date] ?? "")
        const amount = parseAmount(r[map.amount] ?? "")
        const description = map.description >= 0 ? (r[map.description] ?? "").trim() : ""
        return { date, amount, description }
      }),
    [body, map],
  )
  const valid = parsed.filter((p) => p.date && Number.isFinite(p.amount) && p.amount !== 0)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const parsedRows = parseCsv(await file.text())
    if (parsedRows.length < 2) {
      toast.error(t("tx.import.empty"))
      return
    }
    setRows(parsedRows)
    setFileName(file.name)
    const h = parsedRows[0]
    setMap({
      date: Math.max(0, guess(h, ["fecha", "date"])),
      amount: Math.max(0, guess(h, ["monto", "importe", "amount", "cargo", "abono"])),
      description: guess(h, ["descripcion", "descripción", "concepto", "description", "detalle"]),
    })
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (valid.length === 0) {
      toast.error(t("tx.import.noValid"))
      return
    }
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/transactions/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: form.get("accountId"),
        defaultType: mode,
        rows: valid.map((p) => ({ date: p.date!.toISOString(), amount: p.amount, description: p.description || null })),
      }),
    })
    setLoading(false)
    if (res.ok) {
      const data = await res.json()
      toast.success(data.skipped ? t("tx.import.doneSkipped", { imported: data.imported, skipped: data.skipped }) : t("tx.import.done", { n: data.imported }))
      setOpen(false)
      setRows([])
      setFileName("")
      router.refresh()
    } else {
      toast.error(t("tx.import.error"))
    }
  }

  return (
    <CreateDialog
      label={t("tx.import.label")}
      title={t("tx.import.title")}
      description={t("tx.import.desc")}
      icon={Upload}
      open={open}
      onOpenChange={setOpen}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("tx.import.account")} htmlFor="csv-account">
          <NativeSelect name="accountId" id="csv-account" required>
            <option value="">{t("tx.field.select")}</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </NativeSelect>
        </FormField>

        <FormField label={t("tx.import.file")} htmlFor="csv-file">
          <Input id="csv-file" type="file" accept=".csv,text/csv" onChange={onFile} className="border-line bg-surface file:mr-2 file:rounded file:border-0 file:bg-muted-faint file:px-2 file:py-1 file:text-xs" />
        </FormField>

        {rows.length > 0 && (
          <>
            <p className="text-xs text-muted">{t("tx.import.fileInfo", { file: fileName, rows: body.length, valid: valid.length })}</p>
            <div className="grid grid-cols-3 gap-2">
              <FormField label={t("tx.field.date")} htmlFor="map-date">
                <NativeSelect id="map-date" value={String(map.date)} onChange={(v) => setMap({ ...map, date: Number(v) })}>
                  {headers.map((h, i) => <option key={i} value={i}>{h || t("tx.import.column", { n: i + 1 })}</option>)}
                </NativeSelect>
              </FormField>
              <FormField label={t("tx.field.amount")} htmlFor="map-amount">
                <NativeSelect id="map-amount" value={String(map.amount)} onChange={(v) => setMap({ ...map, amount: Number(v) })}>
                  {headers.map((h, i) => <option key={i} value={i}>{h || t("tx.import.column", { n: i + 1 })}</option>)}
                </NativeSelect>
              </FormField>
              <FormField label={t("tx.field.description")} htmlFor="map-desc">
                <NativeSelect id="map-desc" value={String(map.description)} onChange={(v) => setMap({ ...map, description: Number(v) })}>
                  <option value={NONE}>—</option>
                  {headers.map((h, i) => <option key={i} value={i}>{h || t("tx.import.column", { n: i + 1 })}</option>)}
                </NativeSelect>
              </FormField>
            </div>
            <FormField label={t("tx.import.type")} htmlFor="csv-mode" hint={t("tx.import.typeHint")}>
              <NativeSelect id="csv-mode" value={mode} onChange={(v) => setMode(v as typeof mode)}>
                <option value="auto">{t("tx.import.auto")}</option>
                <option value="expense">{t("tx.import.allExpense")}</option>
                <option value="income">{t("tx.import.allIncome")}</option>
              </NativeSelect>
            </FormField>

            {valid.length > 0 && (
              <div className="max-h-32 overflow-y-auto rounded-md border border-line">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-soft">
                    {valid.slice(0, 5).map((p, i) => (
                      <tr key={i}>
                        <td className="px-2 py-1 text-muted">{p.date!.toISOString().slice(0, 10)}</td>
                        <td className="px-2 py-1 tnum">{mode === "auto" && p.amount < 0 ? "−" : "+"}{Math.abs(p.amount).toFixed(2)}</td>
                        <td className="truncate px-2 py-1">{p.description || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <Button type="submit" className="w-full" disabled={loading || valid.length === 0}>
          {loading ? t("tx.import.submitting") : t("tx.import.submit", { n: valid.length })}
        </Button>
      </form>
    </CreateDialog>
  )
}
