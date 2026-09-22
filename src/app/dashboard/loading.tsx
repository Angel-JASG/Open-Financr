import { LoadingBlock } from "@/components/finance/primitives"
import { getT } from "@/lib/i18n-server"

export default async function Loading() {
  const t = await getT()
  return (
    <div className="space-y-5" aria-busy="true" aria-label={t("common.loading")}>
      <LoadingBlock className="h-8 w-48" />
      <div className="grid gap-4 lg:grid-cols-5">
        <LoadingBlock className="h-40 lg:col-span-3" />
        <LoadingBlock className="h-40 lg:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <LoadingBlock className="h-64" />
        <LoadingBlock className="h-64" />
      </div>
    </div>
  )
}
