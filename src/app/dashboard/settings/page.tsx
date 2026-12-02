import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { SettingsContent } from "@/components/settings/settings-content"
import { DangerZone } from "@/components/settings/danger-zone"
import { serialize } from "@/lib/serialize"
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
        members={serialize(members) as any}
        hasRecoveryCode={!!user.recoveryCode}
        invitations={serialize(invitations) as any}
      />
      <DangerZone />
    </div>
  )
}
