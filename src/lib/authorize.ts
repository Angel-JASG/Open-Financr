import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Role = "owner" | "admin" | "member"

export async function authorize(requiredRole?: Role): Promise<
  { userId: string; orgId: string; membership: { role: string } }
> {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) throw new Error("Unauthorized")
  if (user.tokenVersion !== session.user.tokenVersion) throw new Error("Unauthorized")

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId: user.activeOrgId } },
  })
  if (!membership) throw new Error("Forbidden")

  if (requiredRole) {
    const hierarchy = { owner: 3, admin: 2, member: 1 } as Record<string, number>
    if ((hierarchy[membership.role] || 0) < (hierarchy[requiredRole] || 0)) {
      throw new Error("Forbidden")
    }
  }

  return { userId: user.id, orgId: user.activeOrgId, membership }
}
