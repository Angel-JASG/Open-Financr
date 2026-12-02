import { prisma } from "./prisma"
import { getT } from "./i18n-server"

export async function generateNotifications(userId: string, orgId: string) {
  const now = new Date()
  const t = await getT()

  // 1. Overdue events
  const overdueEvents = await prisma.event.findMany({
    where: { organizationId: orgId, status: "pending", date: { lt: now } },
  })
  for (const event of overdueEvents) {
    const amount = event.amount != null ? Number(event.amount).toFixed(2) : t("notif.overdue.noAmount")
    await ensureNotification(userId, `overdue_event:${event.id}`, {
      title: t("notif.overdue.title"),
      message: t("notif.overdue.message", { title: event.title, amount }),
      link: "/dashboard/calendar",
      type: "warning",
    })
  }

  // 2. Goals nearing deadline
  const goals = await prisma.goal.findMany({
    where: { organizationId: orgId, deadline: { not: null, lt: new Date(now.getTime() + 30 * 86400000) } },
  })
  for (const goal of goals) {
    const progress = Number(goal.targetAmount) > 0 ? (Number(goal.currentAmount) / Number(goal.targetAmount)) * 100 : 0
    if (progress < 100) {
      await ensureNotification(userId, `goal_deadline:${goal.id}`, {
        title: t("notif.goal.title"),
        message: t("notif.goal.message", { name: goal.name, progress: progress.toFixed(0) }),
        link: "/dashboard/goals",
        type: "warning",
      })
    }
  }

  // 3. Low emergency fund (one notification per month)
  const org = await prisma.organization.findUnique({ where: { id: orgId } })
  if (org) {
    const accounts = await prisma.account.findMany({ where: { organizationId: orgId, type: { in: ["bank", "cash"] } } })
    const liquid = accounts.reduce((s, a) => s + Number(a.balance), 0)
    const txs = await prisma.transaction.findMany({
      where: { organizationId: orgId, type: "expense", date: { gte: new Date(now.getFullYear(), now.getMonth() - 3, 1) } },
    })
    const monthlyExp = txs.reduce((s, tx) => s + Number(tx.amount), 0) / 3
    const months = monthlyExp > 0 ? liquid / monthlyExp : 999

    if (months < org.emergencyFundMonths) {
      await ensureNotification(userId, `emergency:${now.getFullYear()}-${now.getMonth()}`, {
        title: t("notif.emergency.title"),
        message: t("notif.emergency.message", { months: months.toFixed(1), target: org.emergencyFundMonths }),
        link: "/dashboard/accounts",
        type: "warning",
      })
    }
  }
}

/**
 * Upsert by a stable key so changing the UI language updates the text instead
 * of creating a duplicate notification.
 */
async function ensureNotification(
  userId: string,
  dedupeKey: string,
  data: { title: string; message: string; link: string; type: string },
) {
  await prisma.notification.upsert({
    where: { userId_dedupeKey: { userId, dedupeKey } },
    update: { title: data.title, message: data.message, link: data.link, type: data.type },
    create: { userId, dedupeKey, ...data },
  })
}
