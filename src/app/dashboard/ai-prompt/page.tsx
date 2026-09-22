import { Sparkles } from "lucide-react"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { getT } from "@/lib/i18n-server"

export default async function AIPromptPage() {
  const t = await getT()
  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("ai.title")}
        description={t("ai.desc")}
      />
      <div className="rounded-lg border border-line bg-surface shadow-card">
        <EmptyState
          icon={Sparkles}
          title={t("ai.soon.title")}
          hint={t("ai.soon.hint")}
        />
      </div>
    </div>
  )
}
