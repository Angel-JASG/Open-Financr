import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { SettingsContent } from "@/components/settings/settings-content"
import { serialize } from "@/lib/serialize"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { activeOrg: true, recoveryCode: true },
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

  return (
    <SettingsContent
      user={{ id: user.id, name: user.name || "", email: user.email, image: user.image }}
      org={user.activeOrg}
      members={serialize(members) as any}
      hasRecoveryCode={!!user.recoveryCode}
      invitations={serialize(invitations) as any}
    />
  )
}
