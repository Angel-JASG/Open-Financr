import { redirect } from "next/navigation"

export default function IncomeReportRedirect() {
  redirect("/dashboard/reports?tab=income")
}
