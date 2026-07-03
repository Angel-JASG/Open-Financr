import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

function getNextDate(date: Date, recurringType: string | null): Date {
  const next = new Date(date)
  // ponytail: set day to 1 first to avoid end-of-month overflow (Jan 31 + 1 month → Mar 3)
  const day = next.getDate()
  if (recurringType === "monthly") {
    next.setDate(1)
    next.setMonth(next.getMonth() + 1)
    next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()))
  } else if (recurringType === "weekly") {
    next.setDate(next.getDate() + 7)
  } else if (recurringType === "yearly") {
    next.setFullYear(next.getFullYear() + 1)
  } else {
    next.setMonth(next.getMonth() + 1)
  }
  return next
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const event = await prisma.event.findUnique({ where: { id } })
    if (!event || event.organizationId !== user.activeOrgId)
      return NextResponse.json({ error: "Not found" }, { status: 404 })

    if (event.isRecurring && event.recurringType) {
      const nextDate = getNextDate(event.date, event.recurringType)
      const updated = await prisma.event.update({
        where: { id }, data: { date: nextDate, status: "pending" },
      })
      return NextResponse.json(updated)
    }

    const updated = await prisma.event.update({
      where: { id },
      data: { status: event.status === "paid" ? "pending" : "paid" },
    })
    return NextResponse.json(updated)
  } catch (e) {
    console.error("event pay error:", e)
    return NextResponse.json({ error: "Failed to process" }, { status: 500 })
  }
}
