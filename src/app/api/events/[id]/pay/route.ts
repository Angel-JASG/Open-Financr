import { NextResponse } from "next/server"
import { withOrg } from "@/lib/api"
import { prisma } from "@/lib/prisma"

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

export const POST = withOrg(async ({ orgId }, _req, { id }) => {
  const event = await prisma.event.findFirst({ where: { id, organizationId: orgId } })
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 })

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
})
