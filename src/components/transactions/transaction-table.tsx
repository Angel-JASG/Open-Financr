"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/finance/native-select"
import { formatDate, cn } from "@/lib/utils"
import { Search, ArrowUpDown, ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { EmptyState } from "@/components/finance/primitives"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { ReceiptText } from "lucide-react"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

type Transaction = {
  id: string
  type: string
  amount: number
  description: string | null
  date: string
  accountId: string
  categoryId: string | null
  projectId: string | null
  tags: string[]
  category: { id: string; name: string; color: string; type: string } | null
  account: { id: string; name: string }
  transferAccount: { id: string; name: string } | null
  project: { id: string; name: string } | null
}

/** Shape returned by GET /api/transactions?limit=... (Decimal and Date as JSON). */
type ApiTransaction = Omit<Transaction, "amount" | "date"> & { amount: string | number; date: string }

export function TransactionTable({
  transactions: initial,
  currency,
  nextCursor,
  total: initialTotal,
}: {
  transactions: Transaction[]
  currency: string
  nextCursor: string | null
  total: number
}) {
  const t = useT()
  const [transactions, setTransactions] = useState(initial)
  const [cursor, setCursor] = useState(nextCursor)
  const [loadingMore, setLoadingMore] = useState(false)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [sort, setSort] = useState<"date" | "amount">("date")
  const [total, setTotal] = useState(initialTotal)
  const firstRender = useRef(true)

  const buildParams = useCallback(
    (cursor?: string) => {
      const params = new URLSearchParams({ limit: "100" })
      if (search.trim()) params.set("q", search.trim())
      if (typeFilter !== "all") params.set("type", typeFilter)
      if (cursor) params.set("cursor", cursor)
      return params
    },
    [search, typeFilter],
  )

  const mapItems = useCallback(
    (items: ApiTransaction[]): Transaction[] =>
      items.map((tx) => ({
        ...tx,
        amount: Number(tx.amount),
        date: new Date(tx.date).toISOString(),
      })),
    [],
  )

  // Search and type filtering happen on the server; debounce to avoid a request
  // per keystroke. The first render uses the server-rendered page as-is.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const handle = setTimeout(() => {
      fetch(`/api/transactions?${buildParams()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { items: ApiTransaction[]; nextCursor: string | null; total: number } | null) => {
          if (!data) return
          setTransactions(mapItems(data.items))
          setCursor(data.nextCursor)
          setTotal(data.total)
        })
        .catch(() => toast.error(t("tx.loadError")))
    }, 300)
    return () => clearTimeout(handle)
  }, [buildParams, mapItems, t])

  async function loadMore() {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const res = await fetch(`/api/transactions?${buildParams(cursor)}`)
      if (!res.ok) {
        toast.error(t("tx.loadError"))
        return
      }
      const data = (await res.json()) as { items: ApiTransaction[]; nextCursor: string | null; total: number }
      setTransactions((previous) => [...previous, ...mapItems(data.items)])
      setCursor(data.nextCursor)
      setTotal(data.total)
    } catch {
      toast.error(t("tx.loadError"))
    } finally {
      setLoadingMore(false)
    }
  }

  const filtered = [...transactions].sort((a, b) => {
    if (sort === "date") return new Date(b.date).getTime() - new Date(a.date).getTime()
    return b.amount - a.amount
  })

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-muted" aria-hidden />
          <Input
            placeholder={t("tx.searchPlaceholder")}
            aria-label={t("tx.searchAria")}
            className="border-line bg-surface pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <NativeSelect value={typeFilter} onChange={setTypeFilter} aria-label={t("tx.filterAria")} className="w-[132px]">
            <option value="all">{t("tx.filter.all")}</option>
            <option value="income">{t("tx.filter.income")}</option>
            <option value="expense">{t("tx.filter.expense")}</option>
            <option value="transfer">{t("tx.filter.transfer")}</option>
          </NativeSelect>
          <Button
            variant="outline"
            size="icon"
            aria-label={sort === "date" ? t("tx.sortByAmount") : t("tx.sortByDate")}
            title={sort === "date" ? t("tx.sortByAmount") : t("tx.sortByDate")}
            onClick={() => setSort(sort === "date" ? "amount" : "date")}
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">{t("tx.col.movement")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("tx.col.category")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("tx.col.account")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("tx.col.date")}</TableHead>
              <TableHead className="pr-4 text-right">{t("tx.col.amount")}</TableHead>
              <TableHead className="w-10"><span className="sr-only">{t("tx.col.actions")}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6}>
                  <EmptyState
                    icon={ReceiptText}
                    title={transactions.length === 0 ? t("tx.empty.title") : t("tx.noResults.title")}
                    hint={transactions.length === 0 ? t("tx.empty.hint") : t("tx.noResults.hint")}
                  />
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((tx) => {
                const isIncome = tx.type === "income"
                const isTransfer = tx.type === "transfer"
                return (
                  <TableRow key={tx.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                            isTransfer ? "bg-primary-soft text-primary" : isIncome ? "bg-income-soft text-income" : "bg-expense-soft text-expense"
                          )}
                        >
                          {isTransfer ? <ArrowLeftRight className="h-3.5 w-3.5" /> : isIncome ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-medium">{tx.description || (isTransfer ? t("tx.transfer") : t("tx.noDescription"))}</p>
                          <p className="text-xs text-muted md:hidden">
                            {tx.category?.name}{tx.category && " · "}{formatDate(tx.date)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {isTransfer ? (
                        <span className="text-[13px] text-muted">{t("tx.transfer")}</span>
                      ) : tx.category ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px]">
                          <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: tx.category.color }} />
                          {tx.category.name}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-[13px] text-muted lg:table-cell">
                      {isTransfer && tx.transferAccount ? `${tx.account.name} → ${tx.transferAccount.name}` : tx.account.name}
                    </TableCell>
                    <TableCell className="hidden text-[13px] text-muted sm:table-cell">{formatDate(tx.date)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <CurrencyDisplay value={isIncome ? tx.amount : -tx.amount} currency={currency} signed tone={isTransfer ? "neutral" : isIncome ? "income" : "expense"} className="text-[13.5px] font-semibold" />
                    </TableCell>
                    <TableCell className="pr-2">
                      <ConfirmDelete name={tx.description || t("tx.deleteName")} onConfirm={() => fetch(`/api/transactions/${tx.id}`, { method: "DELETE" })} />
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {total > 0 && (
        <p className="tnum text-xs text-muted" role="status">
          {total !== 1 ? t("tx.countMany", { n: total }) : t("tx.countOne", { n: total })}
        </p>
      )}
      {cursor && (
        <div className="flex justify-center pt-1">
          <Button variant="outline" size="sm" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? t("tx.loadingMore") : t("tx.loadMore")}
          </Button>
        </div>
      )}
    </div>
  )
}
