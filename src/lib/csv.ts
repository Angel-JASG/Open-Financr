/** Minimal RFC4180-ish CSV parser: handles quoted fields, commas, and newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += c
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ",") {
      row.push(field); field = ""
    } else if (c === "\n") {
      row.push(field); rows.push(row); row = []; field = ""
    } else if (c !== "\r") {
      field += c
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""))
}

/** Parse a money cell: strips currency symbols/spaces, handles 1.234,56 and 1,234.56. */
export function parseAmount(raw: string): number {
  let s = raw.trim().replace(/[^\d.,-]/g, "")
  const lastDot = s.lastIndexOf(".")
  const lastComma = s.lastIndexOf(",")
  if (lastDot !== -1 && lastComma !== -1) {
    // The separator that comes last is the decimal one.
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "")
  } else if (lastComma !== -1) {
    s = s.replace(",", ".")
  }
  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : Number.NaN
}

/** Parse a date cell. Accepts ISO (yyyy-mm-dd) and LatAm dd/mm/yyyy or dd-mm-yyyy. */
export function parseDateValue(raw: string): Date | null {
  const s = raw.trim()
  if (!s) return null
  const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/)
  if (m) {
    const [, a, b, y] = m
    const year = y.length === 2 ? 2000 + Number(y) : Number(y)
    const d = new Date(year, Number(b) - 1, Number(a))
    if (!Number.isNaN(d.getTime())) return d
  }
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}
