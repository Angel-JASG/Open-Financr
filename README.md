<div align="center">

# Open Financr

**Finanzas personales y de negocio, en tu servidor.**
Self-hosted · Open source · Sin telemetría

[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-0.1.0%20beta-orange.svg)](#estado)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)

</div>

---

## Qué es

Un dashboard para llevar tus finanzas personales y las de tu negocio en el mismo
lugar: cuentas, transacciones, presupuestos, proyectos, comprobantes en PDF,
impuestos estimados, portafolio de cripto y un laboratorio de investigación de
empresas.

Todo corre en tu infraestructura. No hay cuentas en la nube, ni telemetría, ni
datos saliendo de tu servidor.

## Capturas

![Dashboard](https://raw.githubusercontent.com/Angel-JASG/Open-Financr/main/docs/screenshots/dashboard-home.png)
<sub>**Dashboard** · health score, patrimonio y flujo del mes</sub>

![Transacciones](https://raw.githubusercontent.com/Angel-JASG/Open-Financr/main/docs/screenshots/transactions.png)
<sub>**Transacciones** · búsqueda y filtros en servidor</sub>

![Cuentas](https://raw.githubusercontent.com/Angel-JASG/Open-Financr/main/docs/screenshots/accounts-list.png)
<sub>**Cuentas** · saldos derivados de las transacciones</sub>

![Research](https://raw.githubusercontent.com/Angel-JASG/Open-Financr/main/docs/screenshots/research.png)
<sub>**Research de inversiones** · fundamentales, entorno y tesis</sub>

## Funcionalidades

### 💰 Finanzas
- Dashboard con health score (0–100), patrimonio neto, fondo de emergencia y gráficas.
- Transacciones con categorías, cuentas, proyectos, búsqueda y filtros en servidor.
- Cuentas de banco, efectivo, crédito e inversión; saldo derivado de las transacciones.
- Transferencias entre cuentas.
- Categorías jerárquicas y reglas de auto-categorización.
- Presupuestos por categoría y calendario de pagos recurrentes.
- Simulador de interés compuesto y pago de deudas.
- Reportes P&L con exportación CSV y PDF.

### 🏢 Negocio
- Multi-organización (personal y empresa) con roles owner/admin/member.
- Proyectos con P&L, kanban y notas.
- Comprobantes de venta en **PDF no fiscal** (no son CFDI ni están timbrados).
- Plantillas de impuestos configurables (estimaciones, no declaraciones).

### 📈 Inversiones
- Laboratorio por empresa: fundamentales anuales, entorno, sentimiento, tesis y plan de salida.
- Score 0–100 y semáforo comprar/vigilar/descartar.
  **Herramienta educativa, no asesoría financiera.**
- Portafolio con ganancia/pérdida.
- Datos manuales por defecto; Yahoo Finance y Finnhub son opcionales.

### 🧰 Herramientas
- Importación CSV con mapeo de columnas y deduplicación segura.
- Portafolio de cripto (CoinGecko).
- Conexión bancaria **experimental**: solo el proveedor simulado está completo.
  Plaid y Belvo son esqueletos que requieren tus propias credenciales y acuerdos.
- i18n español/inglés, PWA, command palette y notificaciones.

## Stack

| Capa | Tecnología |
|---|---|
| App | Next.js 16 (App Router) · React 19 · TypeScript |
| UI | TailwindCSS v4 · shadcn/ui sobre `@base-ui/react` |
| Datos | Prisma 7 · PostgreSQL 16 |
| Auth | NextAuth v5 · JWT · TOTP 2FA · códigos de recuperación |
| Extras | Recharts · jsPDF · @dnd-kit |
| Despliegue | Docker · docker compose |

## Instalación rápida

Guía completa: **[docs/install.md](docs/install.md)**.

```bash
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd Open-Financr

cp .env.example .env
# Sustituye TODOS los valores "change-me":
#   openssl rand -hex 32   → AUTH_SECRET
#   openssl rand -hex 32   → BANK_ENCRYPTION_KEY
#   openssl rand -hex 16   → POSTGRES_PASSWORD

docker compose run --rm migrate   # crea el esquema
docker compose up -d              # arranca la app
```

Abre <http://localhost:3000> y crea tu cuenta. PostgreSQL no se publica al host.

**Datos demo (solo desarrollo):**

```bash
docker compose run --rm seed
# admin@openfinancr.com / admin123
```

> El seed se niega a ejecutarse con `NODE_ENV=production` y no debe usarse en una
> instancia pública.

Requisitos: Docker 24+ y Compose v2. Para desarrollo local: Node.js 20.9+ y
PostgreSQL 16+.

## Documentación

| Guía | Contenido |
|---|---|
| [Instalación](docs/install.md) | Docker, desarrollo local y actualizaciones |
| [Producción](docs/production.md) | TLS, backups, migraciones y checklist |
| [Arquitectura](ARCHITECTURE.md) | Capas, auth, datos y proveedores |
| [Seguridad](SECURITY.md) | Modelo, límites y reporte de vulnerabilidades |
| [Contribuir](CONTRIBUTING.md) | DCO, tests y convenciones |
| [Changelog](CHANGELOG.md) | Cambios por versión |

## Configuración

`AUTH_SECRET`, `BANK_ENCRYPTION_KEY`, `DATABASE_URL` y las credenciales de
PostgreSQL son **obligatorias en producción**. La app rechaza arrancar si faltan,
si son demasiado cortas o si conservan un valor de ejemplo.

| Variable | Descripción | Default |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciales de PostgreSQL | `openfinancr` / — / `openfinancr` |
| `DATABASE_URL` | Conexión PostgreSQL (desarrollo local) | `postgresql://openfinancr:...@localhost:5434/openfinancr` |
| `AUTH_SECRET` | Firma de sesiones JWT. **Obligatoria en producción** | — |
| `AUTH_TRUST_HOST` | Confiar en la cabecera Host tras un proxy | `true` |
| `BANK_ENCRYPTION_KEY` | Cifra tokens bancarios y secretos 2FA. **Obligatoria en producción** | — |
| `NEXTAUTH_URL` | URL pública | `http://localhost:3000` |
| `TRUST_PROXY` | Aceptar `X-Forwarded-For` para rate limiting | `false` |
| `SECURITY_STORE` | `postgres` (multi-instancia) o `memory` (una instancia) | `postgres` en prod |
| `APP_PORT` | Puerto del host para la app | `3000` |
| `NEXT_PUBLIC_DEMO_MODE` | Banco simulado y datos demo | `false` |
| `PLAID_*`, `BELVO_*` | Conexión bancaria experimental | — |
| `FINNHUB_API_KEY` | Bolsa opcional; también por organización | — |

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

Los tests de integración truncan la base de datos entre casos y se niegan a correr
contra un host no local salvo que definas `ALLOW_REMOTE_TEST_DB=true`.

## Estado

> **0.1.0 — beta inicial.** No es una versión estable ni un producto terminado.
> La API y el esquema pueden cambiar. Úsalo con datos reales solo con backups y
> después de leer las limitaciones.

| | |
|---|---|
| Tests | 27 unitarios/integración · 4 E2E |
| Migraciones | 22 |
| Licencia | AGPL-3.0-or-later |

### Limitaciones conocidas

- Beta: la API y el esquema pueden cambiar sin migración automática.
- Rate limiting y anti-replay TOTP usan PostgreSQL en producción; `memory` es
  solo para una instancia.
- Si falta una tasa de cambio, el importe se suma sin convertir (1:1) y la app
  muestra un aviso; los totales pueden ser inexactos.
- Yahoo Finance no tiene API pública y sus términos prohíben el acceso
  automatizado: es opt-in y puede dejar de funcionar sin aviso.
- Las conexiones bancarias reales (Plaid/Belvo) no están completas.
- La imagen de runtime pesa ~1.42 GB; migraciones y seed usan una imagen de
  herramientas aparte (`docker compose run --rm migrate|seed`).
- La interfaz solo cubre español e inglés.

## Proveedores externos

| Proveedor | Uso | Necesita clave |
|---|---|---|
| open.er-api | Tipos de cambio | No |
| CoinGecko | Precios cripto | No (límite gratuito) |
| Yahoo Finance | Bolsa (opt-in) | No |
| Finnhub | Bolsa | Sí, por organización |
| Plaid / Belvo | Banca (experimental) | Sí |

## Repositorios

| Repositorio | Rol |
|---|---|
| [Kitzuna · Alpyr/Open-Financr](https://git.alpyr.net/Alpyr/Open-Financr) | **Original y público canónico.** |
| GitHub | **Mirror** del repositorio de Kitzuna. |

> Solo hay un repositorio: `Alpyr/Open-Financr` en **Kitzuna** (`git.alpyr.net`).
> GitHub es únicamente un espejo; no es un repositorio independiente.

## Seguridad

- Reporta vulnerabilidades en privado: [SECURITY.md](SECURITY.md).
- Licencia: **AGPL-3.0-or-later** ([LICENSE](LICENSE)).
- Avisos de terceros y fuentes: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
Las contribuciones se licencian bajo AGPL-3.0-or-later (DCO: `git commit -s`).

---

<div align="center">

Hecho para LatAm · Sin telemetría · Tus datos, tu servidor

</div>
