# Auditoría de lanzamiento — Open Financr 0.1.0

- **Fecha:** 2026-12-02
- **Commit auditado:** `97dff1d` (`main`, sincronizado con `origin/main`)
- **Alcance:** repositorio completo — código, esquema, migraciones, dependencias, documentación, Docker y configuración.
- **Método:** lectura estática de archivos, inspección de Git y del `package-lock.json`. No se ejecutaron `lint`, `typecheck`, `self-check`, `build` ni tests: `node_modules` no está instalado en el checkout. Todo lo que se afirma aquí es verificable en el árbol de trabajo; lo que no se pudo comprobar se marca explícitamente.

> Esta auditoría documenta hechos comprobables. No atribuye autoría ni intención. Las referencias `archivo:línea` corresponden al commit auditado.

---

## 0. Estado de la verificación

| Comprobación | Estado |
|---|---|
| `git status` limpio, sin stashes ni cambios sin commitear | ✅ verificado |
| Historial: 7 commits, rama única `main` | ✅ verificado |
| Conteo de modelos, rutas, páginas y migraciones | ✅ verificado con `grep`/`find` |
| Licencias de dependencias | ✅ verificado desde `package-lock.json` |
| Lint / typecheck / build / tests | ❌ **no ejecutados** (sin `node_modules`) |
| Instalación desde cero con Docker | ❌ **no ejecutada** |
| Flujos en navegador | ❌ **no ejecutados** |

Ningún hallazgo de este documento debe leerse como "corregido": describe el estado actual.

---

## 1. Estado del repositorio

- **Remoto:** `git.alpyr.net/Alpyr/Open-Financr.git` (infraestructura privada). La documentación y algunas cadenas apuntan a GitHub.
- **Commits:** 7 originales. Licencia relicenciada de MIT a AGPL-3.0-or-later en `10db689`.
- **Autores:** dos identidades de autor con correos personales en los metadatos de Git (ver PRIV-02).
- **Tamaño:** 253 archivos versionados; ~16.275 líneas TS/TSX; 58 rutas API; 24 páginas de dashboard; 60 componentes; 29 modelos Prisma; 18 migraciones.
- **Historial (2026-12-02):** se reescribió el historial **localmente** para eliminar `Investigacion del tema/` (LEG-01). Resultado: 8 commits, 0 rutas de transcripciones en `git log --all`. El remoto sigue sin cambios; el push forzado del historial limpio es una decisión pendiente.

---

## 2. Arquitectura y stack

| Capa | Tecnología | Notas |
|---|---|---|
| Framework | Next.js 16.2.10 (App Router, Turbopack) | `output: standalone` |
| UI | React 19.2.4, Tailwind v4, shadcn/ui sobre `@base-ui/react` | sin Radix; `asChild` no existe |
| Datos | Prisma 7.8 + PostgreSQL 16, cliente generado en `src/generated/prisma` (gitignored) | `prisma.config.ts` aporta la URL |
| Auth | NextAuth v5 beta.31, credentials + JWT | sin adapter de Prisma en uso |
| Dinero | `Decimal` en DB → `Number()` en agregaciones | ver FIN-01 |
| Proveedores | Yahoo/Finnhub/manual (bolsa), Plaid/Belvo/mock (banca), CoinGecko y open.er-api (mercado) | ver LEG-04, SEC-15 |
| Middleware | `src/proxy.ts` (nombre de middleware en Next 16) | protege `/dashboard` y `/api/*` salvo `/api/auth/*` |

**Fortalezas demostrables**

- Autorización centralizada: `withOrg()` (`src/lib/api.ts`) resuelve sesión, organización activa y rol; `assertInOrg()` valida cada id referenciado. Cierra IDOR y evita mass-assignment.
- Validación de entrada con zod en todas las rutas que escriben (`src/lib/schemas.ts`); los objetos desconocidos se descartan.
- Saldos derivados: `recomputeAccountBalance()` recalcula desde `initialBalance` + transacciones en lugar de mutar el saldo a mano.
- Cifrado AES-256-GCM para tokens bancarios y secretos TOTP; códigos de recuperación hasheados con bcrypt y de un solo uso.
- i18n con paridad forzada por tipos (`en: Record<MessageKey, string>`).
- Dockerfile multi-stage, usuario no-root, migraciones versionadas.

---

## 3. Modelo de datos

29 modelos. Núcleo: `User`, `Organization`, `Membership`, `Account`, `Transaction`, `Category`, `Budget`, `Goal`, `Event`, `Project`, `Task`, `Note`, `Invoice`, `Client`, `BankConnection`, `Invitation`, `Notification`, `RecoveryCode`, `CryptoHolding`, `Company` + 5 tablas satélite, `StockPosition`, `TaxTemplate`, `CategoryRule`.

Observaciones:

- Aislamiento por organización mediante `organizationId` en todas las tablas de negocio, con índices en las principales. Correcto.
- `User.activeOrgId` es FK obligatoria: no se puede borrar una organización sin reasignar antes a sus usuarios (relevante para PRIV-01).
- Importes en `DECIMAL(65,30)`: correcto en DB. El problema está en la capa de aplicación (FIN-01).
- 18 migraciones con `migration_lock.toml`. La migración `20260922135204_initial_balance` rellena `initialBalance` a partir del saldo previo; es correcta en su orden cronológico (las transferencias llegan en la migración siguiente).

---

## 4. Superficie de API y autorización

- 58 rutas. Todas las de negocio pasan por `withOrg(handler, role?)`.
- Roles con jerarquía `owner > admin > member` en `src/lib/authorize.ts`.
- Excepciones deliberadas a `withOrg`: `/api/auth/*` (público) e `/api/invitations` (token).
- `src/proxy.ts` devuelve 401 a `/api/*` sin sesión y redirige `/dashboard` a `/login`.
- `handleApiError()` mapea `HttpError`, `ZodError` y errores conocidos de Prisma; no filtra detalles internos al cliente.

Riesgos detectados: ver SEC-06 a SEC-11.

---

## 5. Inventario de funcionalidades: real vs anunciado

| Funcionalidad | Estado real | Evidencia |
|---|---|---|
| Cuentas, transacciones, transferencias, categorías, reglas | Implementado | `src/app/api/{accounts,transactions,categories,category-rules}` |
| Presupuestos, metas, calendario de pagos | Implementado | rutas + páginas |
| Patrimonio neto, health score, fondo de emergencia | Implementado | `src/lib/finance.ts`, `src/app/dashboard/page.tsx` |
| Reportes + export CSV/PDF | Implementado | `src/app/dashboard/reports` |
| Multi-organización, miembros, roles, invitaciones | Implementado | `src/app/api/organizations`, `members`, `invite` |
| Proyectos con P&L, kanban, notas | Implementado | `src/app/dashboard/projects`, `kanban`, `notes` |
| Facturas PDF | Implementado **como PDF no fiscal** | `src/app/api/invoices` |
| Impuestos | Implementado como **estimación configurable**, no cálculo fiscal certificado | `src/app/dashboard/taxes` |
| Research de empresas + score + portafolio | Implementado | `src/lib/stocks`, `src/app/dashboard/research`, `portfolio` |
| Import CSV con mapeo y deduplicación | Implementado (ver FIN-03) | `src/app/api/transactions/import` |
| Crypto portfolio | Implementado (depende de CoinGecko) | `src/app/dashboard/crypto` |
| Conexión bancaria | **Parcial**: `mock` funcional; Plaid/Belvo son stubs sin flujo Link/OAuth completo | `src/lib/bank/providers` |
| Simulador, perfil de riesgo | Implementado (cálculo local) | páginas respectivas |
| Asistente IA | **Placeholder** ("próximamente") | `src/app/dashboard/ai-prompt` |
| Notificaciones | Implementado, con textos fijos en español (UX-01) | `src/lib/notifications.ts` |
| PWA / manifest | Implementado | `src/app/manifest.ts` |

**Conclusión:** el producto es más ancho de lo que un 0.1.0 suele ser. El trabajo de lanzamiento no es construir, sino **acotar lo que se anuncia**, cerrar seguridad y probar.

---

## 6. Hallazgos de seguridad

Severidad: **C** crítica · **H** alta · **M** media · **B** baja.

| ID | Sev | Hallazgo | Evidencia | Impacto |
|---|---|---|---|---|
| SEC-01 | C | Clave de cifrado con respaldo público si falta `BANK_ENCRYPTION_KEY` | `src/lib/crypto.ts:10-13` | Tokens bancarios y secretos TOTP cifrados con una constante conocida |
| SEC-02 | C | `AUTH_SECRET` con valor por defecto en Compose | `docker-compose.yml` | Sesiones falsificables en despliegues "rápidos" |
| SEC-03 | C | Demo activada por defecto en `.env.example` | `.env.example` | Endpoints de demo abiertos; contradice al Compose y al README |
| SEC-04 | C | Seed con credenciales conocidas y `TRUNCATE ... CASCADE` | `prisma/seed.ts` | Destrucción de datos si se ejecuta sobre una BD real |
| SEC-05 | H | JWT no se invalida al cambiar contraseña, activar 2FA o expulsar miembro | `src/lib/auth.ts` | Sesiones robadas sobreviven hasta 30 días |
| SEC-06 | H | Email normalizado para el rate limit pero no para la consulta | `src/lib/auth.ts:27-33` | Bypass del límite por variantes de mayúsculas; login roto para emails con mayúsculas |
| SEC-07 | H | `clientIp()` confía en `X-Forwarded-For` sin proxy de confianza | `src/lib/rate-limit.ts` | Bypass de límites de login/registro/recuperación |
| SEC-08 | H | CSP con `unsafe-eval`/`unsafe-inline` en producción; sin HSTS | `next.config.ts` | Superficie XSS mayor; falta transporte seguro declarado |
| SEC-09 | H | Aceptar invitación no valida el email del invitado; sin rate limit al invitar | `src/app/api/invitations/accept/route.ts` | Cualquier usuario con el enlace entra; spam de invitaciones |
| SEC-10 | H | TOTP sin anti-replay | `src/lib/totp.ts` | Un código interceptado puede reutilizarse en la ventana ±1 |
| SEC-11 | H | PostgreSQL con `postgres/postgres` y puerto publicado en el host | `docker-compose.yml` | BD expuesta en la red del host |
| SEC-12 | M | Rate limiting solo en memoria | `src/lib/rate-limit.ts` | Ineficaz con más de una instancia (ya documentado) |
| SEC-13 | M | Sin escaneo de dependencias ni auditoría en CI | `.github/workflows/ci.yml` | CVEs sin detectar |
| SEC-14 | M | `ids` de crypto interpolados sin codificar en la URL de CoinGecko | `src/app/api/market/route.ts` | Entrada de usuario en URL saliente |
| SEC-15 | M | Providers externos usan `any` y no validan respuestas | `src/lib/{bank,stocks}/providers` | Fallos silenciosos o excepciones con shapes inesperados |
| SEC-16 | M | `next-auth` v5 **beta** en producción | `package.json` | API inestable y superficie de CVE en evolución |
| SEC-17 | B | `poweredByHeader` no desactivado | `next.config.ts` | Divulgación de stack |

---

## 7. Privacidad y cumplimiento

| ID | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| PRIV-01 | C | La política de privacidad promete borrado de cuenta, organización y datos desde ajustes; **no existe endpoint de borrado** (solo quitar miembros) | `privacy.s5.b` en `src/lib/i18n.ts`; `src/app/api/organizations/[id]/members` |
| PRIV-02 | H | Los metadatos de Git contienen correos personales del autor | `git log --format='%ae'` |
| PRIV-03 | M | La política remite a "el repositorio de GitHub"; el remoto es Gitea privado | `privacy.s6.b`, `CONTRIBUTING.md` |
| PRIV-04 | M | No hay exportación de datos del usuario (portabilidad) | no existe endpoint |
| PRIV-05 | B | `notifications.ts` persiste títulos en español como clave de deduplicación | `src/lib/notifications.ts:38` |

**Nota:** PRIV-01 y PRIV-04 no son "fallos de código" aislados: son una promesa pública que el software no cumple. O se implementa, o se corrige el texto. No se puede publicar con la promesa intacta.

---

## 8. Legal y licencias

| ID | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| LEG-01 | C | 8 transcripciones literales de vídeos de terceros, versionadas en Git (208 KB) | `Investigacion del tema/` |
| LEG-02 | H | Se anuncia "facturación electrónica" y "CFDI-ready"; las facturas son PDF con folio por timestamp, sin timbrado | `README.md:10`, `CHANGELOG.md` (2.1.0), `src/app/api/invoices/route.ts` |
| LEG-03 | H | Score "comprar/vigilar/descartar" con precios objetivo sin descargo visible en la UI | `src/app/dashboard/research`, `portfolio` |
| LEG-04 | H | Yahoo Finance como proveedor por defecto; sus ToS prohíben acceso automatizado | `src/lib/stocks/providers/yahoo.ts` |
| LEG-05 | H | `THIRD_PARTY_NOTICES.md` incompleto: faltan deps directas y las licencias no permisivas | ver detalle abajo |
| LEG-06 | M | `CONTRIBUTING.md` no declara bajo qué licencia entran las contribuciones (sin DCO/CLA) | `CONTRIBUTING.md` |
| LEG-07 | B | Badge de licencia dice `AGPL-3.0`, el archivo es `-or-later` | `README.md:3` |
| LEG-08 | B | Marcas reales en datos de ejemplo (bancos, tarjetas, servicios) | `prisma/seed.ts` |
| LEG-09 | B | `public/logo.svg` contiene un raster embebido sin metadatos de autoría | `public/logo.svg` |

**Detalle LEG-05 — licencias no permisivas presentes en el árbol de dependencias**

| Licencia | Paquetes | Obligación |
|---|---|---|
| `Apache-2.0 AND LGPL-3.0-or-later` | `sharp`, 10 × `@img/sharp-libvips-*` | Empaquetados en la imagen Docker. Aviso + posibilidad de sustituir |
| `MPL-2.0` | `lightningcss`, `axe-core` | Copyleft por archivo; aviso |
| `CC-BY-4.0` | `caniuse-lite` | Atribución |
| `SIL OFL 1.1` | Geist, Geist Mono, Space Grotesk (auto-hospedadas por `next/font`) | Texto de licencia en la distribución |
| `Python-2.0`, `Unlicense`, `0BSD`, `Zlib` | `argparse`, `postgres`, `tslib`, `pako` | Permisivas; aviso |

Faltan además en el aviso las dependencias directas: `@base-ui/react`, `@dnd-kit/*`, `lucide-react`, `class-variance-authority`, `tailwind-merge`, `next-themes`, `date-fns`, `sonner`, `tw-animate-css`, `zod`, `qrcode`, `@prisma/adapter-pg`. Y figura `@auth/prisma-adapter`, que no se usa (PKG-01).

---

## 9. Exactitud financiera

| ID | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| FIN-01 | H | Los saldos y agregados se calculan en coma flotante: `Number(decimal)` + `reduce` y escritura del saldo como `number` en una columna `Decimal` | `src/lib/accounts.ts`, `src/app/dashboard/page.tsx`, `reports` |
| FIN-02 | H | Si falta una tasa de cambio, `convert()` devuelve el importe **sin convertir** (1:1) y el total sale mal en silencio | `src/lib/fx.ts` |
| FIN-03 | M | La deduplicación de CSV usa `fecha + importe + descripción`: dos movimientos legítimos idénticos el mismo día se descartan | `src/app/api/transactions/import/route.ts` |
| FIN-04 | M | `bank/sync` hace 2 consultas por movimiento, asume `MXN` al crear cuentas y nombra la cuenta con el id externo | `src/app/api/bank/sync/route.ts` |
| FIN-05 | M | `GET /api/transactions` devuelve todas las transacciones sin paginación | `src/app/api/transactions/route.ts` |
| FIN-06 | B | `Math.min(...times)` sobre un CSV grande puede desbordar la pila | `src/app/api/transactions/import/route.ts` |

**Matiz honesto sobre FIN-01:** con importes de consumo normal el error es de céntimos o nulo, porque `Number` conserva enteros exactos hasta 2⁵³. No es una bomba, pero es el tipo de detalle que en una app financiera se corrige antes de llamarla "confiable": la aritmética debe ser decimal o en céntimos enteros, no `reduce` de `number`.

---

## 10. Experiencia de usuario y accesibilidad

| ID | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| UX-01 | M | Notificaciones con títulos fijos en español aunque exista i18n | `src/lib/notifications.ts:12,27,38,54` |
| UX-02 | M | Página "Asistente IA" publicada como "próximamente"; componente `ComingSoon` sin uso | `src/app/dashboard/ai-prompt`, `src/components/coming-soon.tsx` |
| UX-03 | M | Mensajes de error de API en español fijo, no traducidos | `src/app/api/**` |
| UX-04 | M | README referencia capturas inexistentes (`dashboard.png`, `accounts.png`) | `README.md:12-14` |
| UX-05 | B | Sin `robots.txt` ni sitemap | — |
| UX-06 | B | `i18n.ts` de 2.384 líneas en un solo archivo | `src/lib/i18n.ts` |

No se auditó accesibilidad en navegador (sin ejecución). El código sí incluye skip-link, roles de listbox en la command palette y `aria-label` en navegación.

---

## 11. Pruebas y confiabilidad

- **Única prueba ejecutable:** `scripts/self-check.ts` (118 líneas) sobre lógica pura: zod, rate limit, health score, CSV, reglas de categoría, FX, score de inversión.
- **No hay** tests de integración con PostgreSQL, de autenticación, de autorización por rol/organización, de operaciones financieras ni E2E.
- **No hay** verificación de deriva de migraciones.
- CI existente: `npm ci → prisma generate → lint → typecheck → self-check → build` (sin tests, sin auditoría de dependencias).

| ID | Sev | Hallazgo |
|---|---|---|
| QUAL-01 | H | `npm run lint` **falla en el commit base**: 37 errores (32 `@typescript-eslint/no-explicit-any`) y 13 warnings. El CI actual no puede pasar |
| TEST-01 | M | Cobertura insuficiente para una aplicación financiera |
| TEST-02 | M | Sin tests de aislamiento por organización ni de roles |
| TEST-03 | B | Sin comprobación de deriva entre `schema.prisma` y migraciones |

---

## 12. Distribución e instalación

| ID | Sev | Hallazgo | Evidencia |
|---|---|---|---|
| DIST-01 | H | `docker-compose.yml` publica PostgreSQL en el host y usa credenciales por defecto | `docker-compose.yml` |
| DIST-02 | M | Sin healthcheck del servicio `app` | `docker-compose.yml` |
| DIST-03 | M | No hay guía de producción (TLS, backups, restauración, Redis para rate limit) | — |
| DIST-04 | M | Variables `PLAID_*`, `BELVO_*`, `FINNHUB_*` no documentadas | `README.md` (tabla de entorno) |
| DIST-05 | B | `.env.example` y README discrepan sobre el valor por defecto de demo | `.env.example`, `README.md` |
| DIST-06 | B | Sin `.nvmrc` ni `engines` en `package.json` | `package.json` |

La instalación con Docker **no se ejecutó** en esta auditoría; la Fase 5 la valida desde cero.

---

## 13. Auditoría de procedencia

- **Código:** 7 commits, todos de identidades del mismo autor. No hay commits de terceros, submódulos, `vendor/` ni parches aplicados.
- **Dependencias:** resueltas del registro público de npm con `package-lock.json` v3. Sin dependencias desde Git ni tarballs externos. Licencias revisadas en la sección 8.
- **Transcripciones:** material de terceros sin licencia (LEG-01). **No deben distribuirse.**
- **Logo:** raster embebido en SVG sin metadatos de autoría. **Requiere confirmación del autor antes de publicar**; no se asume procedencia.
- **Contribuciones:** no hay CLA ni DCO; sin contribuciones externas hasta la fecha.

---

## 14. Decisiones abiertas (bloqueantes)

1. **LEG-01 vs. preservar historial.** Las transcripciones están en el historial. Las dos reglas — "preserva los 7 commits" y "no incluyas material de terceros" — no pueden cumplirse a la vez si el repo se publica con historia. Opciones: (a) reescribir el historial (7 commits, sin colaboradores externos, riesgo bajo), (b) publicar un espejo limpio sin historia, (c) publicar con historia asumiendo el riesgo (no recomendado).
2. **PRIV-01/PRIV-04.** ¿Implementar borrado y exportación de datos, o corregir la política para que describa lo que existe?
3. **LEG-04.** ¿Yahoo sigue siendo el proveedor por defecto, o pasa a opt-in con `manual` por defecto?
4. **PRIV-02.** Los correos personales están en los metadatos de Git. Conservarlos es habitual en OSS, pero es una decisión explícita, no un descuido.
5. **Alcance de 0.1.0.** ¿Se anuncia la conexión bancaria como "experimental (solo mock)" o se oculta hasta tener el flujo completo?

---

## 15. Estado de corrección (2026-12-02)

| Hallazgo | Estado | Verificación ejecutada |
|---|---|---|
| LEG-01 transcripciones | ✅ | `filter-branch` + `gc`: 0 rutas en `git log --all`; backup en `/tmp/opencode` |
| SEC-01 clave de cifrado | ✅ | 4 casos con `tsx`: sin clave falla, placeholder falla, clave válida hace roundtrip, dev avisa |
| SEC-02 secretos en Compose | ✅ | `docker compose config` sin `.env` falla con mensaje explícito |
| SEC-03 demo por defecto | ✅ | `.env.example` y README en `false` |
| SEC-04 seed destructivo | ✅ | guard por `NODE_ENV` + `SEED_RESET`; nombre personal eliminado |
| SEC-05 invalidación de sesiones | ✅ | migración aplicada en base limpia; test de integración de `tokenVersion` |
| SEC-06 normalización de emails | ✅ | test de schema; login con `mode: insensitive` |
| SEC-07 X-Forwarded-For | ✅ | `TRUST_PROXY` documentado; comportamiento revisado |
| SEC-08 CSP/HSTS | ✅ | `curl -I` en la imagen: sin `unsafe-eval`, sin `X-Powered-By`, con HSTS |
| SEC-09 invitaciones | ✅ | vinculadas al email; rate limit en creación |
| SEC-10 replay TOTP | ✅ | test unitario: segundo uso rechazado |
| SEC-11 Postgres expuesto | ✅ | puerto comentado en Compose |
| SEC-12 rate limit en memoria | ✅ | `SECURITY_STORE=postgres` en producción; test de integración del contador compartido |
| SEC-13 escaneo de dependencias | ✅ | `npm run audit` local; sin CI por decisión del proyecto |
| SEC-15 validación de providers | ✅ | respuestas de Plaid, Belvo, Yahoo y Finnhub validadas con zod |
| SEC-16 next-auth beta | ⚠️ | actualizado a 5.0.0-beta.32; sigue siendo beta |
| PRIV-01 / PRIV-04 borrado y exportación | ✅ | test de integración de borrado; exportación JSON |
| PRIV-02 correos en metadatos de Git | ⏳ decisión | no se reescriben sin aprobación explícita |
| FIN-01 saldos | ✅ | test de integración: céntimos exactos (100 × 0.10 = −10) |
| FIN-01 agregados del dashboard | ⚠️ | siguen en coma flotante; documentado |
| FIN-02 tasas ausentes | ✅ | `convertDetailed` + aviso visible en dashboard, cuentas, reportes e ingresos |
| FIN-03 dedupe CSV | ✅ | test unitario: conserva duplicados legítimos y omite los ya guardados |
| FIN-04 sync bancario | ✅ | agrupa por cuenta del proveedor, resuelve por `externalId` y deduplica con índice único + `skipDuplicates` |
| FIN-05 paginación | ✅ | cursor en la API + "Cargar más" en la tabla |
| QUAL-01 lint | ✅ | `npm run lint` → 0 errores, 0 warnings |
| TEST-01 / TEST-02 | ✅ | 27 tests Vitest (unitarios + integración) y 4 E2E |
| LEG-02 / LEG-03 facturación y asesoría | ✅ | comprobantes no fiscales + descargos visibles |
| LEG-04 Yahoo | ✅ | proveedor manual por defecto; Yahoo opt-in con aviso |
| LEG-05 avisos de terceros | ✅ | LGPL, MPL, CC-BY y OFL documentados |
| LEG-06 DCO | ✅ | contribuciones bajo AGPL + `git commit -s` |
| UX-01 notificaciones | ✅ | claves i18n es/en |
| UX-02 página IA | ✅ | página y navegación retiradas |
| UX-04 capturas | ✅ | 4 capturas reales generadas con el seed |
| DIST-01..06 | ✅ | imagen construida; migraciones, seed y app ejecutados desde cero |
| S12 aislamiento por organización | ✅ | tests de jerarquía de roles y `tokenVersion` con PostgreSQL real |

**Verificación final ejecutada:** `lint` 0 · `typecheck` 0 · `self-check` ok · `build` ok ·
27 tests Vitest · 4 E2E · 22 migraciones desde cero · `prisma migrate diff` vacío ·
imagen Docker construida, migrada, sembrada y servida (200 / 307 a `/login`).
Versiones: Next 16.4.6, NextAuth 5.0.0-beta.32, Prisma 7.10.1, Zod 4.6.7.

**Riesgo de dependencias:** `npm audit --omit=dev` deja 3 avisos altos, todos en la
cadena del CLI de Prisma (`effect` ReDoS vía `@prisma/config`). No hay versión
estable con el arreglo (Prisma 8 sigue en RC) y la app no ejecuta esa ruta con
entrada no confiable. Se revisa en cada actualización de Prisma.

**Pendiente de decisión:** push forzado del historial limpio y correos personales en
los metadatos de Git (PRIV-02). No se ejecutó ninguno de los dos.

## Resumen por severidad

| Severidad | Cantidad |
|---|---|
| Crítica | 6 (SEC-01..04, LEG-01, PRIV-01) |
| Alta | 15 |
| Media | 17 |
| Baja | 8 |

**Veredicto:** los 6 bloqueantes están cerrados y verificados. El proyecto es un
**candidato honesto a 0.1.0 beta**: build reproducible, 22 migraciones desde cero,
27 tests de integración/unitarios, 4 E2E, `lint` y `typecheck` limpios, e
instalación Docker verificada de punta a punta (compose, migración, seed y login).
Quedan limitaciones documentadas (agregados multi-moneda en float, 3 avisos de la
cadena del CLI de Prisma, bancos experimentales, imagen de 1.42 GB) y dos
decisiones pendientes: el push del historial limpio y los correos personales en
los metadatos de Git.
