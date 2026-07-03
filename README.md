# Open Financr

Gestión financiera personal y empresarial — self-hosted, open source.

Dashboard moderno con dark mode, multi-organización (personal + empresa), tracking de ingresos/gastos, crypto portfolio, facturación electrónica, impuestos, y más.

## Stack

- **Next.js 16** + TypeScript + App Router
- **TailwindCSS v4** + shadcn/ui (base-ui)
- **Prisma 7** + PostgreSQL 16
- **NextAuth.js v5** (credentials + JWT)
- **Recharts** para gráficas interactivas
- **jsPDF** para exportar facturas y reportes
- **@dnd-kit** para drag-and-drop (kanban + notas pizarrón)
- **Docker** + docker compose

## Quick Start

### Docker (recomendado — un comando)

```bash
# 1. Clonar
git clone https://github.com/tuusuario/open-financr.git
cd open-financr

# 2. Configurar
cp .env.example .env
# Edita .env con tus valores (o deja los defaults para probar)

# 3. Iniciar
docker compose up -d

# 4. Migrar y seedear
docker compose exec app npx prisma migrate deploy
docker compose exec app npx tsx prisma/seed.ts

# 5. Abrir
# http://localhost:3000
# Login: admin@openfinancr.com / admin123
```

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

### 🛠 Herramientas
- **Crypto Portfolio** — Precios en tiempo real (CoinGecko), tracking de ganancia/pérdida
- **Kanban** — Drag-and-drop entre columnas, prioridades
- **Notas pizarrón** — Posicionamiento libre, sticky notes de colores
- **Conexión bancaria** — Panel demo con cuentas mock (habilitar con `NEXT_PUBLIC_DEMO_MODE=true`)
- **IA Prompt** — Genera prompt con todos tus datos financieros para pegar en ChatGPT/Claude
- **Consejos inteligentes** — Tips contextuales basados en tu salud financiera real

### 🔐 Seguridad
- **Auth** — JWT con NextAuth.js v5, credenciales + sesión persistente
- **Recuperación** — Código de recuperación (sin email), generado al registrarse
- **Roles** — Owner > Admin > Member, con jerarquía de permisos en API

## Estructura del proyecto

```
src/
  app/
    (auth)/          # login, register, recovery
    dashboard/       # layout + 19 páginas del dashboard
    api/             # 20+ API routes (REST)
  components/
    dashboard/       # StatsCards, charts, widgets, tips
    transactions/    # Form, table
    layout/          # Sidebar, header, notification bell
    ui/              # shadcn/ui primitives (button, card, dialog, etc.)
  lib/               # prisma, auth, authorize, utils, serialize
prisma/
  schema.prisma      # 20 modelos
  seed.ts            # Datos de prueba realistas
```

## Variables de entorno

| Variable | Descripción | Default |
|---|---|---|
| `DATABASE_URL` | Conexión PostgreSQL | `postgresql://postgres:postgres@localhost:5433/openfinancr` |
| `AUTH_SECRET` | Secreto para JWT (generar con `openssl rand -base64 32`) | — |
| `NEXTAUTH_URL` | URL base de la app | `http://localhost:3000` |
| `NEXT_PUBLIC_DEMO_MODE` | Habilitar panel demo de banco y datos de prueba | `true` |

## API de mercado

Endpoints gratuitos para datos financieros reales (sin API key):

| Endpoint | Fuente |
|---|---|
| `GET /api/market?type=rates` | Tasas de cambio USD/MXN/EUR/COP/ARS |
| `GET /api/market?type=stocks&symbols=AAPL,TSLA` | Precios de acciones (Yahoo Finance) |
| `GET /api/market?type=crypto&ids=bitcoin,ethereum` | Precios crypto (CoinGecko) |

## Licencia

MIT — ver [LICENSE](LICENSE)

## Créditos

Construido con Next.js, Prisma, TailwindCSS, shadcn/ui, Recharts, y @dnd-kit.
Inspirado en principios de finanzas personales y educación financiera para LatAm.
