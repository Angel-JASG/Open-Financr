import { NextResponse } from "next/server"
import { ZodError, type ZodType } from "zod"
import { authorize } from "./authorize"
import { Prisma } from "@/generated/prisma/client"

export type OrgContext = {
  userId: string
  orgId: string
  role: string
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

type RouteParams = Record<string, string>
type Handler = (ctx: OrgContext, req: Request, params: RouteParams) => Promise<Response> | Response

/** Parse and validate a JSON body. Throws HttpError(400) on malformed JSON. */
export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    throw new HttpError(400, "JSON inválido")
  }
  return schema.parse(raw)
}

/** Verify an entity id belongs to the caller's org. Throws HttpError(404) otherwise. */
export async function assertInOrg(
  orgId: string,
  refs: Partial<Record<"accountId" | "transferAccountId" | "categoryId" | "projectId" | "clientId", string | null | undefined>>,
) {
  const checks: Promise<unknown>[] = []
  if (refs.accountId) checks.push(prismaRef("account", refs.accountId, orgId))
  if (refs.transferAccountId) checks.push(prismaRef("account", refs.transferAccountId, orgId))
  if (refs.categoryId) checks.push(prismaRef("category", refs.categoryId, orgId))
  if (refs.projectId) checks.push(prismaRef("project", refs.projectId, orgId))
  if (refs.clientId) checks.push(prismaRef("client", refs.clientId, orgId))
  await Promise.all(checks)
}

// Lazy import keeps the prisma client out of the module graph until needed.
async function prismaRef(model: "account" | "category" | "project" | "client", id: string, orgId: string) {
  const { prisma } = await import("./prisma")
  const found = await (prisma[model] as { findFirst: (args: unknown) => Promise<unknown> }).findFirst({
    where: { id, organizationId: orgId },
    select: { id: true },
  })
  if (!found) throw new HttpError(404, `${model} no encontrado`)
}

/**
 * Wraps an API route handler with auth, org scoping, and consistent error
 * handling. Replaces the per-route copy of session/activeOrg lookups.
 */
export function withOrg(handler: Handler, requiredRole?: "owner" | "admin" | "member") {
  return async (req: Request, routeCtx?: { params?: Promise<RouteParams> }) => {
    try {
      const { userId, orgId, membership } = await authorize(requiredRole)
      const params = routeCtx?.params ? await routeCtx.params : {}
      return await handler({ userId, orgId, role: membership.role }, req, params)
    } catch (e) {
      return handleApiError(e)
    }
  }
}

export function handleApiError(e: unknown): Response {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status })
  if (e instanceof ZodError) return NextResponse.json({ error: "Datos inválidos", issues: e.issues }, { status: 400 })
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2025") return NextResponse.json({ error: "No encontrado" }, { status: 404 })
    if (e.code === "P2002") return NextResponse.json({ error: "Ya existe" }, { status: 409 })
    if (e.code === "P2003") return NextResponse.json({ error: "Referencia inválida" }, { status: 400 })
  }
  const msg = e instanceof Error ? e.message : ""
  if (msg === "Unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (msg === "Forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  console.error("api error:", e)
  return NextResponse.json({ error: "Error interno" }, { status: 500 })
}
