import { cn, formatCurrency } from "@/lib/utils"

type Tone = "neutral" | "income" | "expense" | "warning" | "danger" | "info" | "success"

const tones: Record<Tone, string> = {
  neutral: "",
  income: "text-income",
  expense: "text-expense",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  success: "text-success",
}

/** Financial figure: tabular numerals, optional sign and semantic tone. */
export function CurrencyDisplay({
  value,
  currency = "MXN",
  tone = "neutral",
  signed = false,
  className,
}: {
  value: number | string
  currency?: string
  tone?: Tone
  signed?: boolean
  className?: string
}) {
  const num = typeof value === "string" ? parseFloat(value) : value
  const text = formatCurrency(Math.abs(num), currency)
  const sign = signed ? (num < 0 ? "−" : num > 0 ? "+" : "") : num < 0 ? "−" : ""
  return (
    <span className={cn("tnum font-medium whitespace-nowrap", tones[tone], className)}>
      {sign}
      {text}
    </span>
  )
}

/** Context label above a figure (e.g. "Patrimonio neto"). */
export function FigureLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[13px] text-muted", className)}>{children}</p>
}
