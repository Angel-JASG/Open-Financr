# Open Financr

[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)](https://www.postgresql.org)

Gestión financiera personal y de negocio, self-hosted y open source.

> **Estado: 0.1.0 — beta inicial.** No es una versión estable ni un producto
> terminado. Úsalo con datos reales solo después de leer las limitaciones y de
> tener backups.

## Qué es

Un dashboard para llevar tus finanzas personales y las de tu negocio en el mismo
lugar: cuentas, transacciones, presupuestos, proyectos, comprobantes en PDF,
impuestos estimados, portafolio de cripto y un laboratorio de investigación de
empresas. Todo corre en tu servidor; no hay cuentas en la nube ni telemetría.

| Dashboard | Transacciones |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Transacciones](docs/screenshots/transactions.png) |

## Funcionalidades reales

### Finanzas
- Dashboard con health score (0–100), patrimonio neto, fondo de emergencia y
  gráficas.
- Transacciones con categorías, cuentas, proyectos, filtros y búsqueda.
- Cuentas de banco, efectivo, crédito e inversión; saldo derivado de las
  transacciones.
- Transferencias entre cuentas.
- Categorías jerárquicas y reglas de auto-categorización.
- Presupuestos por categoría.
- Calendario de pagos recurrentes.
- Simulador de interés compuesto y pago de deudas.
- Reportes P&L con exportación CSV y PDF.

### Negocio
- Multi-organización (personal y empresa) con roles owner/admin/member.
- Proyectos con P&L, kanban y notas.
- Comprobantes de venta en **PDF no fiscal** (no son CFDI ni están timbrados).
- Plantillas de impuestos configurables (estimaciones, no declaraciones).

### Inversiones
- Laboratorio por empresa: fundamentales anuales, entorno, sentimiento, tesis y
  plan de salida.
- Score 0–100 y semáforo comprar/vigilar/descartar. **Es una herramienta
  educativa, no asesoría financiera.**
- Portafolio con ganancia/pérdida.
- Datos manuales por defecto; Yahoo Finance y Finnhub son opcionales.

### Herramientas
- Importación CSV con mapeo de columnas y detección de duplicados.
- Portafolio de cripto (CoinGecko).
- Conexión bancaria **experimental**: solo el proveedor simulado está completo.
  Plaid y Belvo son esqueletos que requieren tus propias credenciales y acuerdos.
- i18n español/inglés, PWA, command palette y notificaciones.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- TailwindCSS v4 + shadcn/ui sobre `@base-ui/react`
- Prisma 7 + PostgreSQL 16
- NextAuth v5 (credentials + JWT), TOTP 2FA y códigos de recuperación
- Recharts, jsPDF, @dnd-kit
- Docker + docker compose

Detalles de diseño interno en [ARCHITECTURE.md](ARCHITECTURE.md).

## Instalación

Guía completa: [docs/install.md](docs/install.md).

```bash
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd Open-Financr
cp .env.example .env
# Sustituye TODOS los valores "change-me" (openssl rand -hex 32)

docker compose up -d
docker compose run --rm migrate

# Datos demo (opcional, solo desarrollo)
docker compose run --rm seed
# admin@openfinancr.com / admin123
```

Abre <http://localhost:3000>. PostgreSQL no se publica al host por defecto.

Requisitos: Docker 24+ y Compose v2. Para desarrollo local: Node.js 20.9+ y
PostgreSQL 16+.

## Configuración

`AUTH_SECRET` y `BANK_ENCRYPTION_KEY` son **obligatorias en producción** (mínimo
32 caracteres). La app rechaza arrancar si faltan o si conservan un valor de
ejemplo. En desarrollo hay un fallback documentado.

| Variable | Descripción | Default |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciales de PostgreSQL | `openfinancr` / — / `openfinancr` |
| `DATABASE_URL` | Conexión PostgreSQL (desarrollo local) | `postgresql://openfinancr:...@localhost:5434/openfinancr` |
| `AUTH_SECRET` | Firma de sesiones JWT. **Obligatoria en producción** | — |
| `AUTH_TRUST_HOST` | Confiar en la cabecera Host tras un proxy | `true` |
| `BANK_ENCRYPTION_KEY` | Cifra tokens bancarios y secretos 2FA. **Obligatoria en producción** | — |
| `NEXTAUTH_URL` | URL pública | `http://localhost:3000` |
| `TRUST_PROXY` | Aceptar `X-Forwarded-For` para rate limiting | `false` |
| `APP_PORT` | Puerto del host para la app | `3000` |
| `NEXT_PUBLIC_DEMO_MODE` | Banco simulado y datos demo | `false` |
| `PLAID_*`, `BELVO_*` | Conexión bancaria experimental | — |
| `FINNHUB_API_KEY` | Bolsa opcional; también por organización | — |

Guía de producción (TLS, backups, actualizaciones): [docs/production.md](docs/production.md).

## Desarrollo

```bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run self-check` | Checks de lógica pura sin base de datos |
| `npm test` | Vitest: unitarios + integración (requiere `DATABASE_URL`) |
| `npm run test:e2e` | Playwright (requiere base migrada y seed para el login) |
| `npm run audit` | `npm audit --omit=dev` (dependencias de producción) |
| `npm run build` | Build de producción |

Los tests de integración truncan la base de datos entre casos y se niegan a
correr contra un host no local salvo que definas `ALLOW_REMOTE_TEST_DB=true`.

## Limitaciones conocidas

- Beta: la API y el esquema pueden cambiar sin migración automática.
- El rate limiting y el anti-replay de TOTP usan PostgreSQL en producción
  (`SECURITY_STORE=postgres`); `memory` es solo para una instancia.
- Si falta una tasa de cambio, el importe se suma sin convertir (1:1) y la app
  muestra un aviso; los totales pueden ser inexactos.
- Yahoo Finance no tiene API pública y sus términos prohíben el acceso
  automatizado: es opt-in y puede dejar de funcionar sin aviso.
- Las conexiones bancarias reales (Plaid/Belvo) no están completas.
- La imagen de runtime pesa ~1.42 GB; las migraciones y el seed usan una imagen
  de herramientas aparte (`docker compose run --rm migrate|seed`).
- La interfaz solo cubre español e inglés.

## Proveedores externos

| Proveedor | Uso | Necesita clave |
|---|---|---|
| open.er-api | Tipos de cambio | No |
| CoinGecko | Precios cripto | No (límite gratuito) |
| Yahoo Finance | Bolsa (opt-in) | No |
| Finnhub | Bolsa | Sí, por organización |
| Plaid / Belvo | Banca (experimental) | Sí |

## Seguridad

- Reporta vulnerabilidades en privado: ver [SECURITY.md](SECURITY.md).
- Licencia: AGPL-3.0-or-later ([LICENSE](LICENSE)).
- Avisos de terceros y fuentes: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
