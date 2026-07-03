"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Trash2, Search, ArrowUpDown } from "lucide-react"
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
  project: { id: string; name: string } | null
}

type Account = { id: string; name: string }
type Category = { id: string; name: string; type: string }

interface Props {
  transactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  currency: string
}

export function TransactionTable({ transactions: initial, accounts, categories, currency }: Props) {
  const router = useRouter()
  const [transactions] = useState(initial)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [sort, setSort] = useState<"date" | "amount">("date")

  const filtered = transactions
    .filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false
      if (search) {
        const s = search.toLowerCase()
        return (
          t.description?.toLowerCase().includes(s) ||
          t.category?.name.toLowerCase().includes(s) ||
          t.account.name.toLowerCase().includes(s)
        )
      }
      return true
    })
    .sort((a, b) => {
      if (sort === "date") return new Date(b.date).getTime() - new Date(a.date).getTime()
      return b.amount - a.amount
    })

  async function deleteTransaction(id: string) {
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Transacción eliminada")
      router.refresh()
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar transacciones..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v || "all")}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="income">Ingresos</SelectItem>
            <SelectItem value="expense">Gastos</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" onClick={() => setSort(sort === "date" ? "amount" : "date")}>
          <ArrowUpDown className="h-4 w-4" />
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Cuenta</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  {transactions.length === 0 ? "No hay transacciones. Crea la primera." : "Sin resultados."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant={t.type === "income" ? "default" : "destructive"} className="text-xs capitalize">
                        {t.type === "income" ? "Ingreso" : "Gasto"}
                      </Badge>
                      <span className="text-sm">{t.description || "Sin descripción"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {t.category && (
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.category.color }} />
                        <span className="text-sm">{t.category.name}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{t.account.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(t.date)}</TableCell>
                  <TableCell className={`text-right text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                    {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount, currency)}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteTransaction(t.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
