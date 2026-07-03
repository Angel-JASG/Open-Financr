// ponytail: Prisma Decimal + Date → plain values for client component compatibility
export function serialize<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj, (_, value) => {
    if (value && typeof value === "object" && value.constructor?.name === "Decimal")
      return Number(value.toString())
    if (value instanceof Date)
      return value.toISOString()
    return value
  }))
}
