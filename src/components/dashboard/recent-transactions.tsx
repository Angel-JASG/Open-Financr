import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatDate } from "@/lib/utils"
import { ArrowUpRight, ArrowDownRight, ArrowRightLeft } from "lucide-react"

type Transaction = {
  id: string
  type: string
  amount: number
  description: string | null
  date: string
  category: { name: string; color: string } | null
  account: { name: string }
}

interface Props {
  transactions: Transaction[]
  currency: string
}

export function RecentTransactions({ transactions, currency }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimos movimientos</CardTitle>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No hay transacciones aún</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: t.category?.color ? t.category.color + "20" : "#6b728020" }}
                  >
                    {t.type === "income" ? (
                      <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                    ) : t.type === "expense" ? (
                      <ArrowDownRight className="h-4 w-4 text-red-500" />
                    ) : (
                      <ArrowRightLeft className="h-4 w-4 text-blue-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{t.description || t.category?.name || "Sin descripción"}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.category?.name && `${t.category.name} · `}
                      {t.account.name} · {formatDate(t.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    t.type === "income" ? "text-emerald-600" : t.type === "expense" ? "text-red-600" : "text-blue-600"
                  }`}
                >
                  {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                  {formatCurrency(t.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
