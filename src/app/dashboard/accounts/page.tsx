import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { Wallet, CreditCard, Building2, Landmark } from "lucide-react"
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog"

const accountIcons: Record<string, React.ReactNode> = {
  bank: <Building2 className="h-4 w-4" />, cash: <Wallet className="h-4 w-4" />,
  credit: <CreditCard className="h-4 w-4" />, investment: <Landmark className="h-4 w-4" />,
}
const labels: Record<string, string> = { bank: "Banco", cash: "Efectivo", credit: "Crédito", investment: "Inversión" }

export default async function AccountsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")

  const accounts = await prisma.account.findMany({ where: { organizationId: user.activeOrgId } })
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cuentas</h1>
          <p className="text-muted-foreground">Gestiona tus cuentas bancarias y activos</p>
        </div>
        <CreateAccountDialog />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">Balance total</CardTitle></CardHeader>
        <CardContent><p className="text-3xl font-bold">{formatCurrency(totalBalance, user.activeOrg.currency)}</p></CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {accounts.map((a) => (
          <Card key={a.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">{accountIcons[a.type] || <Wallet className="h-4 w-4" />}{a.name}</CardTitle>
              <span className="text-xs text-muted-foreground capitalize">{labels[a.type] || a.type}</span>
            </CardHeader>
            <CardContent>
              <p className={`text-xl font-bold ${Number(a.balance) >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(Number(a.balance), a.currency)}</p>
            </CardContent>
          </Card>
        ))}
        {accounts.length === 0 && <Card className="col-span-full"><CardContent className="py-12 text-center text-muted-foreground">No hay cuentas. Crea tu primera cuenta.</CardContent></Card>}
      </div>
    </div>
  )
}
