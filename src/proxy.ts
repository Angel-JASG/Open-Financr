import { NextResponse } from "next/server"
import { getToken } from "next-auth/jwt"
import { assertProductionSecrets } from "@/lib/env"

export async function proxy(request: Request) {
  // Fail closed and loudly when a production deployment is missing its secrets,
  // instead of silently encrypting data with a public fallback key.
  try {
    assertProductionSecrets()
  } catch (e) {
    console.error("[env] invalid production configuration:", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 })
  }

  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET })
  const url = new URL(request.url)
  const isAuthPage = url.pathname.startsWith("/login") || url.pathname.startsWith("/register") || url.pathname.startsWith("/recovery")
  const isDashboard = url.pathname.startsWith("/dashboard")
  const isApi = url.pathname.startsWith("/api")

  const isAuthApi = url.pathname.startsWith("/api/auth")

  // Redirect unauthenticated users away from dashboard and api routes
  if ((isDashboard || isApi) && !token?.sub && !isAuthApi) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.redirect(new URL("/login", url))
  }

  // Redirect authenticated users away from auth pages
  if (isAuthPage && token?.sub) {
    return NextResponse.redirect(new URL("/dashboard", url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}