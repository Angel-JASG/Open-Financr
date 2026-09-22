// ponytail: dev-only workaround for vercel/next.js#86060. React 19's development
// performance track calls performance.measure() with a negative timestamp when a
// server component aborts or redirects mid-render, which throws a Runtime
// TypeError overlay. Production builds exclude this code path. Delete once the
// upstream fix ships.
if (process.env.NODE_ENV === "development") {
  const original = performance.measure.bind(performance)
  performance.measure = ((...args: Parameters<typeof original>) => {
    try {
      return original(...args)
    } catch (e) {
      if (e instanceof Error && /negative/i.test(e.message)) return undefined as unknown as PerformanceMeasure
      throw e
    }
  }) as typeof performance.measure
}
