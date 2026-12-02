import { NextResponse } from "next/server"
import { compare } from "bcryptjs"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { parseBody, handleApiError } from "@/lib/api"
import { deleteAccountSchema } from "@/lib/schemas"

/**
 * Delete the authenticated user and every organization where they are the only
 * member. Organizations with other members are kept; ownership must be
 * transferred first (409) so data is never deleted behind someone else's back.
 */
export async function DELETE(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { password } = await parseBody(req, deleteAccountSchema)

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        password: true,
        memberships: {
          select: {
            role: true,
            organizationId: true,
            organization: { select: { members: { select: { userId: true } } } },
          },
        },
      },
    })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    if (!(await compare(password, user.password))) {
      return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 400 })
    }

    const soleMemberOrgs: string[] = []
    for (const membership of user.memberships) {
      const hasOtherMembers = membership.organization.members.some((m) => m.userId !== user.id)
      if (!hasOtherMembers) {
        soleMemberOrgs.push(membership.organizationId)
        continue
      }
      if (membership.role === "owner") {
        const otherOwners = await prisma.membership.count({
          where: {
            organizationId: membership.organizationId,
            role: "owner",
            userId: { not: user.id },
          },
        })
        if (otherOwners === 0) {
          return NextResponse.json(
            {
              error:
                "Eres el único propietario de una organización con más miembros. Transfiere la propiedad antes de borrar tu cuenta.",
            },
            { status: 409 },
          )
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      // Delete tenant data explicitly, children first. No schema-level cascades
      // are relied upon, so this keeps working if relations change.
      for (const orgId of soleMemberOrgs) {
        await tx.invoice.deleteMany({ where: { organizationId: orgId } })
        await tx.transaction.deleteMany({ where: { organizationId: orgId } })
        await tx.stockPosition.deleteMany({ where: { organizationId: orgId } })
        await tx.categoryRule.deleteMany({ where: { organizationId: orgId } })
        await tx.budget.deleteMany({ where: { organizationId: orgId } })
        await tx.event.deleteMany({ where: { organizationId: orgId } })
        await tx.task.deleteMany({ where: { organizationId: orgId } })
        await tx.note.deleteMany({ where: { organizationId: orgId } })
        await tx.goal.deleteMany({ where: { organizationId: orgId } })
        await tx.cryptoHolding.deleteMany({ where: { organizationId: orgId } })
        await tx.company.deleteMany({ where: { organizationId: orgId } })
        await tx.client.deleteMany({ where: { organizationId: orgId } })
        await tx.bankConnection.deleteMany({ where: { organizationId: orgId } })
        await tx.taxTemplate.deleteMany({ where: { organizationId: orgId } })
        await tx.account.deleteMany({ where: { organizationId: orgId } })
        // Categories reference each other; break the tree before deleting.
        await tx.category.updateMany({ where: { organizationId: orgId }, data: { parentId: null } })
        await tx.category.deleteMany({ where: { organizationId: orgId } })
        await tx.project.deleteMany({ where: { organizationId: orgId } })
        await tx.invitation.deleteMany({ where: { organizationId: orgId } })
        await tx.membership.deleteMany({ where: { organizationId: orgId } })
      }

      await tx.notification.deleteMany({ where: { userId: user.id } })
      await tx.recoveryCode.deleteMany({ where: { userId: user.id } })
      await tx.session.deleteMany({ where: { userId: user.id } })
      await tx.membership.deleteMany({ where: { userId: user.id } })
      await tx.user.delete({ where: { id: user.id } })
      if (soleMemberOrgs.length > 0) {
        await tx.organization.deleteMany({ where: { id: { in: soleMemberOrgs } } })
      }
    })

    return NextResponse.json({ success: true })
  } catch (e) {
    return handleApiError(e)
  }
}
