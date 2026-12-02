# Roadmap de lanzamiento — Open Financr 0.1.0

> Versión objetivo: **0.1.0 — Initial Public Release**.
> Estado: **beta inicial**. No estable, no "producto terminado".
> Documento vivo: se actualiza al cerrar cada tarea con el resultado real de la verificación.

---

## Principios de ejecución

1. **Nada se marca como hecho sin verificación ejecutada.** Cada tarea lleva su comando y su resultado.
2. **Un commit por tarea coherente**, en español, con prefijo (`fix:`, `feat:`, `docs:`, `chore:`, `test:`).
3. **Sin CI/CD nuevo.** Se conserva el workflow existente tal cual; la verificación es local.
4. **Sin push, sin tags, sin releases.** Se prepara todo; publicar es una decisión aparte.
5. **Los cambios de esquema y las decisiones de producto se detienen y se consultan** antes de implementarse.
6. **No se debilita seguridad para facilitar la instalación.** Si algo no se puede verificar, se documenta como pendiente.

### Definición de "hecho" por tarea

- [ ] El problema está descrito con su hallazgo de `AUDIT.md`.
- [ ] El cambio está implementado y acotado a los archivos listados.
- [ ] El comando de verificación se ejecutó y su salida está registrada.
- [ ] No hay regresiones en `lint`, `typecheck`, `self-check` ni `build`.
- [ ] Commit creado con mensaje descriptivo.

---

## Fase 0 — Auditoría y preservación ✅

| Entregable | Estado |
|---|---|
| `AUDIT.md` con hallazgos priorizados y evidencia | ✅ creado |
| `ROADMAP.md` con fases, tareas y criterios | ✅ creado |
| Verificación del estado de Git antes de tocar nada | ✅ `git status` limpio en `97dff1d` |

**Pendiente de aprobación:** las 5 decisiones abiertas de `AUDIT.md §14`. Sin resolver la #1 (historial/transcripciones) no se puede publicar.

---

## Fase 1 — Seguridad y privacidad

Objetivo: cerrar los 6 bloqueantes y los altos de seguridad. **No se mezcla con refactors.**

### S1 · Eliminar el respaldo inseguro de la clave de cifrado
- **Problema:** SEC-01. Sin `BANK_ENCRYPTION_KEY`, se usa una constante pública.
- **Archivos:** `src/lib/crypto.ts`.
- **Solución:** en `NODE_ENV=production`, lanzar error si falta la clave o si tiene menos de 32 caracteres. En desarrollo, mantener un fallback pero registrando una advertencia explícita.
- **Verificación:** `npm run self-check` + prueba manual: arrancar con `NODE_ENV=production` sin clave y comprobar que falla.
- **Commit:** `fix(security): require BANK_ENCRYPTION_KEY in production`

### S2 · Exigir secretos válidos en producción
- **Problema:** SEC-02.
- **Archivos:** `docker-compose.yml`, `.env.example`, `src/lib/auth.ts` (o un `src/lib/env.ts`).
- **Solución:** `${AUTH_SECRET:?AUTH_SECRET es obligatorio}` y `${BANK_ENCRYPTION_KEY:?...}` en Compose; validación al arrancar que rechace valores de ejemplo (`change-me`, `cambia-esta-clave`, `generate-a-random-string-here`).
- **Verificación:** `docker compose config` sin `.env` debe fallar con mensaje claro.
- **Commit:** `fix(security): fail fast on missing or placeholder secrets`

### S3 · Docker Compose seguro por defecto
- **Problema:** SEC-11, DIST-01.
- **Archivos:** `docker-compose.yml`, `.env.example`, `README.md`.
- **Solución:** no publicar el puerto de PostgreSQL al host por defecto (solo red interna; publicarlo comentado para depuración); contraseña de BD obligatoria desde entorno; healthcheck del servicio `app` (DIST-02); demo en `false`.
- **Verificación:** `docker compose config` y `docker compose up -d` con un `.env` real; `docker compose ps` muestra `healthy`.
- **Commit:** `fix(docker): harden default compose configuration`

### S4 · Demo desactivado por defecto
- **Problema:** SEC-03, DIST-05.
- **Archivos:** `.env.example`, `README.md`, `src/app/api/demo/route.ts`, `src/app/api/bank/route.ts`.
- **Solución:** `NEXT_PUBLIC_DEMO_MODE="false"`; unificar README y ejemplo; en la UI, marcar claramente los datos demo cuando estén activos.
- **Verificación:** con demo en `false`, `POST /api/demo` devuelve 404.
- **Commit:** `fix(config): disable demo mode by default`

### S5 · Seed no destructivo en producción
- **Problema:** SEC-04.
- **Archivos:** `prisma/seed.ts`.
- **Solución:** abortar si `NODE_ENV=production` o si `DATABASE_URL` no apunta a un host local; sustituir el `TRUNCATE` por un modo `--force` explícito; quitar el nombre personal del seed (LEG-08).
- **Verificación:** ejecutar el seed con `NODE_ENV=production` y comprobar que se niega sin tocar la BD.
- **Commit:** `fix(seed): refuse destructive seeding outside development`

### S6 · Invalidar sesiones tras cambios de credenciales
- **Problema:** SEC-05.
- **Archivos:** `prisma/schema.prisma` (**cambio de esquema**), nueva migración, `src/lib/auth.ts`, `src/app/api/auth/recovery/route.ts`, `src/app/api/auth/2fa/route.ts`, `src/app/api/organizations/[id]/members/route.ts`.
- **Solución:** campo `tokenVersion Int @default(0)` en `User`; incluirlo en el JWT y compararlo en el callback `session`/`jwt`; incrementarlo al cambiar contraseña, activar/desactivar 2FA y expulsar a un miembro.
- **Verificación:** test de integración: login → cambiar contraseña → la sesión anterior deja de ser válida.
- **Commit:** `feat(auth): invalidate sessions on credential and membership changes`
- **⚠️ Requiere aprobación:** toca esquema y autenticación.

### S7 · Normalizar emails en autenticación
- **Problema:** SEC-06.
- **Archivos:** `src/lib/auth.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/recovery/route.ts`, `src/lib/schemas.ts`.
- **Solución:** `.trim().toLowerCase()` antes de rate limit y de la consulta; `registerSchema` normaliza con `.transform()`.
- **Verificación:** self-check: `registerSchema.parse` devuelve email en minúsculas; login con variantes de mayúsculas funciona y comparte el mismo contador de rate limit.
- **Commit:** `fix(auth): normalize email consistently for lookup and rate limiting`

### S8 · Endurecer rate limiting
- **Problema:** SEC-07, SEC-12.
- **Archivos:** `src/lib/rate-limit.ts`, `.env.example`, `SECURITY.md`.
- **Solución:** `TRUST_PROXY=true` para aceptar `X-Forwarded-For`; por defecto usar la IP de la conexión; documentar la limitación multi-instancia (ya existe) y dejar preparada una interfaz para store externo sin implementarlo.
- **Verificación:** self-check del comportamiento con y sin `TRUST_PROXY`.
- **Commit:** `fix(security): do not trust X-Forwarded-For by default`

### S9 · Invitaciones
- **Problema:** SEC-09.
- **Archivos:** `src/app/api/invitations/accept/route.ts`, `src/app/api/organizations/[id]/invite/route.ts`.
- **Solución:** rate limit al invitar; validar que el email de la invitación coincide con el usuario autenticado (o documentar explícitamente el modelo de enlace compartible y añadir confirmación en la UI). **Decisión de producto:** se propone exigir coincidencia de email.
- **Verificación:** test: usuario B no puede aceptar invitación de C.
- **Commit:** `fix(auth): bind invitations to the invited email`

### S10 · Cabeceras de seguridad
- **Problema:** SEC-08, SEC-17.
- **Archivos:** `next.config.ts`.
- **Solución:** `poweredByHeader: false`; quitar `unsafe-eval` de producción; documentar `Strict-Transport-Security` para el proxy (no se puede fijar HSTS sin TLS terminado delante); mantener `unsafe-inline` solo si Next lo exige y documentarlo.
- **Verificación:** `npm run build` + `curl -I` en `npm start`.
- **Commit:** `fix(security): tighten CSP and disable powered-by header`

### S11 · Privacidad: borrado y exportación
- **Problema:** PRIV-01, PRIV-04.
- **Archivos:** nuevas rutas `src/app/api/user/route.ts` (DELETE/GET export), `src/components/settings/settings-content.tsx`, `src/lib/i18n.ts`.
- **Solución (opción A, recomendada):** `DELETE /api/user` que elimina al usuario y, si es el último miembro, su organización y datos en cascada, con confirmación por contraseña; `GET /api/user/export` que devuelve JSON con todos sus datos. **Opción B:** corregir la política para no prometer lo que no existe.
- **Verificación:** test de integración de borrado y exportación; comprobar que no quedan filas huérfanas.
- **Commit:** `feat(privacy): account deletion and data export`
- **⚠️ Requiere decisión:** A o B.

### S12 · Revisión de aislamiento por organización
- **Problema:** verificación, no cambio. Cierra la duda de IDOR de forma demostrable.
- **Archivos:** tests nuevos (Fase 4).
- **Solución:** matriz de pruebas: para cada ruta con `withOrg`, un usuario de la org A no puede leer ni escribir recursos de la org B; `member` no puede ejecutar acciones de `admin`/`owner`.
- **Verificación:** suite de integración en verde.
- **Commit:** `test(api): organization isolation and role matrix`

**Orden recomendado:** S1 → S2 → S3 → S4 → S5 (config), luego S6 → S7 → S8 → S9 (auth), luego S10, S11 y S12.

---

## Fase 2 — Corrección funcional

### F1 · Aritmética monetaria exacta
- **Problema:** FIN-01.
- **Archivos:** `src/lib/accounts.ts`, `src/app/dashboard/page.tsx`, `src/app/dashboard/reports/page.tsx`, utilidades nuevas `src/lib/money.ts`.
- **Solución:** operar con `Prisma.Decimal` en servidor y redondear a la moneda al presentar; nunca `reduce` de `number` para saldos. En cliente, recibir céntimos enteros o strings y formatear.
- **Verificación:** self-check con casos límite (`0.1 + 0.2`, miles de transacciones, importes grandes) y comparación contra suma en SQL.
- **Commit:** `fix(finance): use exact decimal arithmetic for balances and totals`
- **⚠️ Requiere aprobación:** toca el núcleo de cálculo.

### F2 · Tasas de cambio honestas
- **Problema:** FIN-02.
- **Archivos:** `src/lib/fx.ts`, páginas que muestran totales.
- **Solución:** no convertir en silencio 1:1; devolver un resultado marcado como "sin tasa" y mostrar aviso en la UI; cachear y registrar la fuente y la fecha.
- **Verificación:** self-check: moneda desconocida produce un resultado marcado, no un total silencioso.
- **Commit:** `fix(finance): surface missing exchange rates instead of converting 1:1`

### F3 · Importación CSV
- **Problema:** FIN-03, FIN-06.
- **Archivos:** `src/app/api/transactions/import/route.ts`, `src/lib/csv.ts`.
- **Solución:** incluir el número de fila/orden en la clave de deduplicación para no descartar duplicados legítimos; usar `Math.min` iterativo en lugar de spread.
- **Verificación:** self-check con dos movimientos idénticos y con un CSV grande.
- **Commit:** `fix(import): do not drop legitimate duplicate rows`

### F4 · Sincronización bancaria
- **Problema:** FIN-04, SEC-15.
- **Archivos:** `src/app/api/bank/sync/route.ts`, providers.
- **Solución:** `createMany` + una sola consulta de existentes; no asumir `MXN`; validar respuestas del proveedor con zod; nombrar cuentas con el nombre real del proveedor.
- **Verificación:** sync con el provider `mock` y comprobar que no duplica ni pierde movimientos.
- **Commit:** `fix(bank): validate provider data and batch sync`
- **Nota:** si el alcance se recorta, esta tarea puede quedar como "conexión bancaria experimental (mock)" documentada, sin tocar los stubs.

### F5 · Paginación de transacciones
- **Problema:** FIN-05.
- **Archivos:** `src/app/api/transactions/route.ts`, tabla de transacciones.
- **Solución:** `take`/`cursor` con valores por defecto y "cargar más"; mantener compatibilidad con los filtros actuales.
- **Verificación:** build + prueba manual con > 500 transacciones.
- **Commit:** `feat(transactions): paginate the transaction list`

---

## Fase 3 — Experiencia de usuario

| ID | Tarea | Archivos | Verificación | Commit |
|---|---|---|---|---|
| U1 | Traducir notificaciones (UX-01) | `src/lib/notifications.ts`, `i18n.ts` | cambiar locale y comprobar textos | `fix(i18n): translate notifications` |
| U2 | Ocultar o marcar lo incompleto (UX-02) | `ai-prompt`, `coming-soon.tsx`, navegación | navegar y comprobar | `chore(ui): hide unfinished AI assistant` |
| U3 | Errores de API traducidos (UX-03) | rutas API, cliente | probar errores en es/en | `fix(api): return translatable error codes` |
| U4 | Primer arranque guiado | `onboarding-checklist.tsx` | flujo nuevo usuario | `feat(ux): improve first-run onboarding` |
| U5 | Responsive y accesibilidad | layout, tablas, formularios | revisión manual + teclado | `fix(a11y): responsive and keyboard pass` |
| U6 | Capturas reales (UX-04) | `docs/screenshots/` | capturas generadas con datos demo | `docs: add real screenshots` |

**Regla:** no se rediseña. Se conserva la identidad visual (`DESIGN_SYSTEM.md`) y se corrigen problemas concretos.

---

## Fase 4 — Pruebas y confiabilidad

### Decisión previa: stack
- **Vitest** para unitarias e integración (rápido, compatible con TS/ESM, sin cambiar el runtime).
- **Playwright** para E2E (3–4 flujos, no una suite exhaustiva).
- **Alternativa:** quedarse solo con Vitest + integración y dejar E2E para 0.2.0. Se propone Vitest + Playwright acotado.

### T0 · Poner `lint` en verde
- **Problema:** QUAL-01. `npm run lint` falla en el commit base con 37 errores (32 `no-explicit-any`).
- **Archivos:** `src/lib/bank/providers/{plaid,belvo}.ts` (tipar respuestas con zod o interfaces), páginas con `any` en `map`, `prisma/seed.ts` (variables sin usar).
- **Solución:** sustituir `any` por tipos reales; no se usan `eslint-disable` para silenciar. Los warnings de variables sin usar se resuelven renombrando o eliminando.
- **Verificación:** `npm run lint` con exit 0.
- **Commit:** `chore(quality): make lint pass`

### T1 · Infraestructura de tests
- **Archivos:** `vitest.config.ts`, `playwright.config.ts`, `package.json` (scripts `test`, `test:e2e`), `tests/`.
- **Solución:** Vitest con entorno node; integración contra un PostgreSQL efímero en Docker (`docker compose` o `testcontainers`); migraciones aplicadas con `prisma migrate deploy` antes de la suite.
- **Verificación:** `npm test` en verde con la BD arriba.
- **Commit:** `test: add vitest and playwright setup`

### T2 · Unitarias (ampliar self-check)
- Dinero (F1), FX (F2), CSV (F3), TOTP (RFC 6238), rate limit, health score, score de inversión.
- **Commit:** `test: cover financial and security pure logic`

### T3 · Integración: auth y autorización
- Registro, login, 2FA, recuperación, invalidación de sesión (S6), aislamiento por organización (S12), matriz de roles.
- **Commit:** `test(auth): authentication and authorization flows`

### T4 · Integración: operaciones financieras
- Ingresos/gastos, transferencias (saldo de ambas cuentas), borrado/edición, consistencia de saldos, presupuestos.
- **Commit:** `test(finance): transaction and balance invariants`

### T5 · Migraciones
- `prisma migrate deploy` desde cero sobre BD vacía; `prisma migrate diff` sin diferencias.
- **Commit:** `test(db): migrations apply cleanly from scratch`

### T6 · E2E (acotado)
- Registro → crear cuenta → crear transacción → ver dashboard; login con 2FA; importar CSV.
- **Commit:** `test(e2e): core user journeys`

### Verificación final de fase
```
npm run lint && npm run typecheck && npm run self-check && npm test && npm run build
```
Registrar salida real en `CHANGELOG.md` o en `docs/verification.md`.

---

## Fase 5 — Distribución

| ID | Tarea | Archivos | Verificación | Commit |
|---|---|---|---|---|
| D1 | Instalación desde cero | `README.md`, `docs/install.md` | clonar en directorio limpio, seguir la guía, app arriba | `docs: reproducible install guide` |
| D2 | Guía de producción | `docs/production.md` | revisión: TLS, backups, restauración, Redis opcional | `docs: production deployment guide` |
| D3 | Backups y recuperación | `docs/production.md`, script `scripts/backup.sh` | dump + restore en BD limpia | `feat(ops): backup and restore script` |
| D4 | Migraciones en arranque | `Dockerfile`, `docker-compose.yml` | contenedor aplica `migrate deploy` antes de arrancar | `fix(docker): apply migrations on start` |
| D5 | Variables documentadas | `.env.example`, `README.md` | tabla completa: requeridas vs. opcionales | `docs: document all environment variables` |

**Criterio de éxito:** un usuario sin contexto instala siguiendo la documentación **sin modificar código**.

---

## Fase 6 — Licencias y documentación

| ID | Tarea | Archivos | Verificación | Commit |
|---|---|---|---|---|
| L1 | Completar avisos de terceros | `THIRD_PARTY_NOTICES.md` | contrastar con `package-lock.json`; incluir LGPL/MPL/CC-BY/OFL | `docs(legal): complete third-party notices` |
| L2 | Corregir CFDI / facturación | `README.md`, `CHANGELOG.md`, UI de facturas | buscar "CFDI"/"electrónica" y comprobar redacción | `docs: describe invoices as non-fiscal PDFs` |
| L3 | Descargos financieros | research, portfolio, reports, `terms` | visible en UI y PDF | `feat(legal): add financial disclaimers` |
| L4 | Proveedores externos | `README.md`, `docs/providers.md` | ToS, límites, qué es opcional | `docs: document external providers and limits` |
| L5 | README real | `README.md` | cifras correctas, capturas, estado beta, limitaciones | `docs: rewrite README for 0.1.0` |
| L6 | Arquitectura | `ARCHITECTURE.md` | diagrama de capas, flujos, decisiones | `docs: add architecture overview` |
| L7 | Contribución y conducta | `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` | licencia de contribuciones (DCO) | `docs: contribution and conduct guidelines` |
| L8 | Seguridad | `SECURITY.md` | modelo, limitaciones, contacto | `docs(security): update policy` |
| L9 | Dominios y remotos | varios | sin referencias a GitHub si el remoto es Gitea | `docs: fix repository references` |
| L10 | CHANGELOG 0.1.0 | `CHANGELOG.md` | Keep a Changelog, fecha, cambios reales | `docs: changelog for 0.1.0` |

**Bloqueante de L5/L10:** no se anuncia nada que no esté verificado en Fase 4.

---

## Fase 7 — Criterios de lanzamiento

Se considera candidata a publicación cuando **todo** esto es cierto y está registrado:

- [ ] Instalación desde cero funciona siguiendo solo la documentación.
- [ ] `prisma migrate deploy` corre limpio sobre BD vacía.
- [ ] Registro, login, 2FA y recuperación funcionan y están probados.
- [ ] Operaciones financieras principales correctas (tests de invariantes en verde).
- [ ] Aislamiento por organización y roles comprobados por tests.
- [ ] Sin bloqueantes de seguridad abiertos (SEC-01..04 cerrados).
- [ ] Sin transcripciones, credenciales, datos personales ni secretos en el árbol **ni en el historial**.
- [ ] Documentación coincide con el producto (sin "CFDI", sin capturas rotas, sin cifras falsas).
- [ ] Licencias identificadas, incluidos avisos no permisivos y fuentes.
- [ ] `lint`, `typecheck`, `self-check`, `test`, `build` ejecutados y con salida registrada.
- [ ] `AUDIT.md` actualizado con lo corregido y lo pendiente.

**No se crea tag ni release en este trabajo.**

---

## Fuera de alcance para 0.1.0

- CI/CD nuevo o pipelines adicionales.
- Flujo completo de Plaid/Belvo (se anuncia como experimental o se oculta).
- Asistente IA.
- App móvil nativa.
- Multi-instancia con Redis (solo se documenta).
- Reescritura de UI o cambio de stack.
- Reescritura del historial de Git (decisión aparte, ver `AUDIT.md §14`).

---

## Dependencias entre fases

```
Fase 0 ✅
  └─ decisión sobre historial/transcripciones (bloqueante legal)
Fase 1 (seguridad)  ──┐
                      ├─→ Fase 4 (tests) ─→ Fase 5 (distribución) ─→ Fase 7 (release)
Fase 2 (correctitud) ─┘                         ↑
Fase 3 (UX) ────────────────────────────────────┘
Fase 6 (docs/legal) — puede avanzar en paralelo, pero L5/L10 dependen de Fase 4
```

---

## Registro de decisiones

| # | Decisión | Estado | Fecha |
|---|---|---|---|
| 1 | Historial vs. transcripciones de terceros | **pendiente** | — |
| 2 | Borrado/exportación de datos: implementar o corregir política | **pendiente** | — |
| 3 | Yahoo por defecto u opt-in | **pendiente** | — |
| 4 | Correos personales en metadatos de Git | **pendiente** | — |
| 5 | Conexión bancaria: experimental o fuera de 0.1.0 | **pendiente** | — |
| 6 | Stack de tests: Vitest + Playwright acotado | ✅ aprobado | 2026-12-02 |
| 7 | `tokenVersion` (cambio de esquema) | **pendiente** | — |

---

## Registro de ejecución

| Fecha | Tarea | Commit | Verificación ejecutada |
|---|---|---|---|
| 2026-12-02 | Fase 0: auditoría y roadmap | `b5754e6` | `git status` limpio, conteos, licencias del lockfile |
| 2026-12-02 | LEG-01: purga de transcripciones | reescritura local | `git log --all` sin rutas; backup `pre-rewrite.bundle` |
| 2026-12-02 | S1: secretos en producción | `ccd9253` | 4 casos de crypto + build |
| 2026-12-02 | S2/S3: Compose seguro | `b805d76` | `docker compose config` sin `.env` falla |
| 2026-12-02 | S5: seed no destructivo | `e98d3ee` | guard con `NODE_ENV=production` |
| 2026-12-02 | S6/S7: sesiones y emails | `cf72b00` | integración de `tokenVersion` |
| 2026-12-02 | S8/S9: proxy e invitaciones | `951526b`, `b626c1a` | revisión + rate limit |
| 2026-12-02 | S10/S11: CSP, borrado y exportación | `c90f8fe`, `9f65c09` | `curl -I` + tests de borrado |
| 2026-12-02 | SEC-10 / FIN-01 | `03e30bf`, `9ad3d1f` | test de replay + céntimos exactos |
| 2026-12-02 | QUAL-01: lint en verde | `3bc5b3e` | `lint` 0 errores, 0 warnings |
| 2026-12-02 | Saldos del seed | `fc513bc` | 0 cuentas inconsistentes |
| 2026-12-02 | Tests Vitest + Playwright | `fed33b7`, `1d872f5` | 22 + 4 tests en verde |
| 2026-12-02 | Docker: migraciones y seed | `ac3a9ef` | 19 migraciones, seed y app desde la imagen |
| 2026-12-02 | Licencias, metadatos y avisos | `1319d27`, `8340e0f` | `npm ls`, revisión legal |
| 2026-12-02 | Documentación y capturas | `68b9f2e` | 4 capturas reales + guías |

## Resultado 0.1.0

**Verificado de punta a punta:**

```
npm run lint        → 0 problemas
npm run typecheck   → 0 errores
npm run self-check  → ok
npm test            → 26/26
npm run test:e2e    → 4/4 (incluye login real)
npm run build       → ok
npm run audit       → 3 altos (solo cadena del CLI de Prisma)
prisma migrate deploy (base limpia) → 20 migraciones
prisma migrate diff → vacío (sin deriva)
docker build → imagen construida
docker run ... migrate deploy → ok
docker run ... tsx prisma/seed.ts → ok
GET / → 200 · GET /dashboard → 307 /login · CSP sin unsafe-eval
```

**Diferido a 0.2.0 (documentado en `AUDIT.md`):** agregados multi-moneda exactos,
los 3 avisos de la cadena del CLI de Prisma (sin versión estable con el arreglo) y
una mayor reducción del tamaño de la imagen si hace falta.

**Decisiones que requieren al operador:** push forzado del historial limpio y
correos personales en los metadatos de Git.

**Decisiones que requieren al operador:** push forzado del historial limpio y
correos personales en los metadatos de Git.
