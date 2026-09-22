import { cn } from "@/lib/utils"

/** Styled native <select> (dynamic data renders reliably, per project convention). */
export function NativeSelect({
  id,
  name,
  required,
  defaultValue,
  value,
  onChange,
  children,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string
  name?: string
  required?: boolean
  defaultValue?: string
  value?: string
  onChange?: (value: string) => void
  children: React.ReactNode
  className?: string
  "aria-label"?: string
}) {
  return (
    <select
      id={id}
      name={name}
      required={required}
      defaultValue={defaultValue}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      aria-label={ariaLabel}
      className={cn(
        "flex h-9 w-full rounded-md border border-line bg-surface px-2.5 text-sm transition-colors",
        "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none",
        className
      )}
    >
      {children}
    </select>
  )
}
