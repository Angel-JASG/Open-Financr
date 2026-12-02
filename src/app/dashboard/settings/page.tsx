import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { SettingsContent } from "@/components/settings/settings-content"
import { DangerZone } from "@/components/settings/danger-zone"
import { PageHeader } from "@/components/finance/primitives"
import { getT } from "@/lib/i18n-server"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      recoveryCode: true,
      activeOrg: {
        select: { id: true, name: true, type: true, currency: true, emergencyFundMonths: true, riskProfile: true, stockProvider: true },
      },
    },
  })
  if (!user) redirect("/login")

  const members = await prisma.membership.findMany({
    where: { organizationId: user.activeOrgId },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
  })

  const invitations = await prisma.invitation.findMany({
    where: { organizationId: user.activeOrgId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  })

  const t = await getT()

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("settings.title")}
        description={t("settings.desc")}
      />
      <SettingsContent
        user={{ id: user.id, name: user.name || "", email: user.email, image: user.image }}
        org={user.activeOrg}
        members={members.map((m) => ({ id: m.id, role: m.role, user: { ...m.user, name: m.user.name ?? "" } }))}
        hasRecoveryCode={!!user.recoveryCode}
        invitations={invitations.map((i) => ({
          id: i.id,
          email: i.email,
          role: i.role,
          token: i.token,
          expiresAt: i.expiresAt.toISOString(),
        }))}
      />
      <DangerZone />
    </div>
  )
}
