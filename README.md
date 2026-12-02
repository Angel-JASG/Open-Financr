# Open Financr

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)](https://www.postgresql.org)

Gestión financiera personal y empresarial — self-hosted, open source.

Dashboard moderno con dark mode, multi-organización (personal + empresa), tracking de ingresos/gastos, crypto portfolio, facturación electrónica, impuestos, y más.

## Capturas

| Dashboard | Conexiones |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Cuentas](docs/screenshots/accounts.png) |

> Añade tus capturas en `docs/screenshots/` (`dashboard.png`, `accounts.png`).

## Stack

- **Next.js 16** + TypeScript + App Router
- **TailwindCSS v4** + shadcn/ui (base-ui)
- **Prisma 7** + PostgreSQL 16
- **NextAuth.js v5** (credentials + JWT)
- **2FA TOTP** (RFC 6238 con `node:crypto`, compatible con Vaultwarden / cualquier autenticador)
- **Recharts** para gráficas interactivas
- **jsPDF** para exportar facturas y reportes
- **@dnd-kit** para drag-and-drop (kanban + notas pizarrón)
- **Docker** + docker compose

## Quick Start

### Docker (recomendado)

```bash
# 1. Clonar
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd open-financr

# 2. Configurar
cp .env.example .env
# Edita .env y sustituye TODOS los valores "change-me".
# Genera secretos con: openssl rand -hex 32

# 3. Iniciar
docker compose up -d

# 4. Migrar y cargar datos demo (solo desarrollo)
docker compose exec app npx prisma migrate deploy
docker compose exec app npx tsx prisma/seed.ts

# 5. Abrir
# http://localhost:3000
# Usuario demo: admin@openfinancr.com / admin123
# Cámbialo antes de exponer la instancia.
```

> El seed se niega a ejecutarse con `NODE_ENV=production`. Si ya existe, exige
> `SEED_RESET=true` para borrar los datos demo.
>
> PostgreSQL **no** se publica al host por defecto: la app lo alcanza por la red
> interna de compose. Para depurar, descomenta el puerto en `docker-compose.yml`.

### Desarrollo local

```bash
# Requisitos: Node.js 20+, PostgreSQL 16+
cp .env.example .env
# Edita DATABASE_URL con tu conexión PostgreSQL

npm install
npx prisma generate
npx prisma migrate dev --name init
npx tsx prisma/seed.ts
npm run dev
```

## Funcionalidades

### 💰 Finanzas
- **Dashboard** — Health score (0-100), patrimonio neto, fondo de emergencia, heatmap de actividad, gráficas interactivas
- **Transacciones** — CRUD con categorías, cuentas, proyectos, filtros, búsqueda, ordenamiento
- **Cuentas** — Banco, efectivo, crédito, inversión. Balance en tiempo real
- **Categorías** — Personalizables con colores, jerarquía padre/hijo
- **Presupuestos** — Budget vs actual por categoría, barra de progreso, alerta de sobrepresupuesto
- **Calendario** — Pagos recurrentes (auto-avance), eventos, recordatorios, vista mensual
- **Simulador** — Interés compuesto, proyección de ahorro, pago de deudas (avalancha/bola de nieve)
- **Reportes** — P&L, exportar CSV, exportar PDF con tablas

### 🏢 Empresa
- **Multi-organización** — Cambia entre Personal y Empresa con un clic
- **Facturación** — Crear facturas, descargar PDF con layout profesional, folio automático
- **Impuestos** — Cálculo de IVA (16%), ISR estimado (tabla progresiva México), gráfica mensual
- **Proyectos** — Sub-dashboard por proyecto con P&L, kanban, notas y eventos
- **Roles** — Owner, Admin, Member. Gestión de miembros desde Settings
- **Perfil de riesgo** — Cuestionario 5 preguntas → recomendación personalizada

### 📈 Inversiones
- **Laboratorio de research** — Ficha por empresa con fundamentales por año, entorno, sentimiento, tesis y plan de salida. Score 0-100 y semáforo comprar / vigilar / descartar.
- **Datos automáticos** — Yahoo Finance por defecto (sin API key; USA y BMV) o Finnhub con tu API key (se guarda cifrada en *Configuración → Datos de mercado*). Entrada manual siempre disponible.
- **Portafolio** — Posiciones con ganancia/pérdida y seguimiento trimestral.

### 🛠 Herramientas
- **Crypto Portfolio** — Precios en tiempo real (CoinGecko), tracking de ganancia/pérdida
- **Kanban** — Drag-and-drop entre columnas, prioridades
- **Notas pizarrón** — Posicionamiento libre, sticky notes de colores
- **Conexión bancaria** — Panel demo con cuentas mock (habilitar con `NEXT_PUBLIC_DEMO_MODE=true`)
- **IA Prompt** — Genera prompt con todos tus datos financieros para pegar en ChatGPT/Claude
- **Consejos inteligentes** — Tips contextuales basados en tu salud financiera real

### 🔐 Seguridad
- **Auth** — JWT con NextAuth.js v5, credenciales + sesión persistente
- **2FA (TOTP)** — Autenticación de dos factores compatible con Vaultwarden, Google Authenticator, etc. Configuración en *Configuración → Autenticación de dos factores*
- **Recuperación** — Código de recuperación (sin email), generado al registrarse
- **Cifrado** — Secretos (tokens bancarios y 2FA) cifrados con AES-256-GCM (`BANK_ENCRYPTION_KEY`)
- **Roles** — Owner > Admin > Member, con jerarquía de permisos en API

## Estructura del proyecto

```
src/
  app/
    (auth)/          # login, register, recovery, 2FA
    dashboard/       # layout + 19 páginas del dashboard
    api/             # 20+ API routes (REST), auth/2fa
  components/
    dashboard/       # StatsCards, charts, widgets, tips
    transactions/    # Form, table
    layout/          # Sidebar, header, notification bell
    ui/              # shadcn/ui primitives (button, card, dialog, etc.)
  lib/               # prisma, auth, authorize, crypto, totp, utils, serialize
  proxy.ts           # middleware de Next.js (proxy) para protección de rutas
prisma/
  schema.prisma      # 20 modelos
  seed.ts            # Datos de prueba realistas
```

## Variables de entorno

`AUTH_SECRET` y `BANK_ENCRYPTION_KEY` son **obligatorias en producción**: la app
rechaza arrancar si faltan, si tienen menos de 32 caracteres o si conservan un
valor de ejemplo. En desarrollo hay un fallback documentado.

| Variable | Descripción | Default |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciales del contenedor PostgreSQL | `openfinancr` / — / `openfinancr` |
| `DATABASE_URL` | Conexión PostgreSQL (desarrollo local; compose la sobrescribe) | `postgresql://openfinancr:...@localhost:5434/openfinancr` |
| `AUTH_SECRET` | Secreto para JWT. **Obligatoria en producción** (`openssl rand -hex 32`) | — |
| `AUTH_TRUST_HOST` | Confiar en la cabecera Host (necesario tras un proxy) | `true` |
| `BANK_ENCRYPTION_KEY` | Cifra tokens bancarios y secretos 2FA (AES-256-GCM). **Obligatoria en producción** (`openssl rand -hex 32`) | — |
| `NEXTAUTH_URL` | URL pública de la app | `http://localhost:3000` |
| `APP_PORT` | Puerto del host para la app | `3000` |
| `NEXT_PUBLIC_DEMO_MODE` | Panel de banco simulado y generador de datos demo | `false` |
| `PLAID_*`, `BELVO_*` | Conexión bancaria opcional (experimental) | — |
| `FINNHUB_API_KEY` | Proveedor de bolsa opcional; también configurable por organización | — |

## API de mercado

Endpoints gratuitos para datos financieros reales (sin API key):

| Endpoint | Fuente |
|---|---|
| `GET /api/market?type=rates` | Tasas de cambio USD/MXN/EUR/COP/ARS |
| `GET /api/market?type=stocks&symbols=AAPL,TSLA` | Precios de acciones (Yahoo Finance) |
| `GET /api/market?type=crypto&ids=bitcoin,ethereum` | Precios crypto (CoinGecko) |

## Licencia

AGPL-3.0-or-later — ver [LICENSE](LICENSE)

## Créditos

Construido con Next.js, Prisma, TailwindCSS, shadcn/ui, Recharts, y @dnd-kit.
Inspirado en principios de finanzas personales y educación financiera para LatAm.
