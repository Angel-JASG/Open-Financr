# Open Financr — Design System

Filosofía: un producto financiero debe transmitir **confianza, claridad y control**.
La interfaz es densa en información pero respirable. El color siempre significa algo;
nunca es decoración. Los números mandan: tabulares, jerarquizados, con contexto.

## Tokens semánticos (`src/app/globals.css`)

Nombres = intención, no color. Prohibido `bg-blue-500`, `text-gray-500`, hex
arbitrario en componentes (excepción: colores elegidos por el usuario y guardados
en DB — categorías, notas — que se renderizan con `style` inline).

| Token | Uso |
|---|---|
| `background` | fondo de app |
| `surface` | sidebar, header, paneles, tablas, dialogs |
| `elevated` | popovers, dropdowns, command palette, tooltips |
| `hover` | hover de filas y items de navegación |
| `muted-faint` | skeletons, tracks, icon-wells |
| `line` / `line-soft` | bordes / divisores (`divide-soft`) |
| `foreground` / `muted` | texto principal / secundario |
| `primary` / `primary-soft` | acción principal, activo nav, focos de marca |
| `income` / `income-soft` | ingresos, positivo, éxito |
| `expense` / `expense-soft` | gastos, salidas |
| `warning` / `warning-soft` | atención (presupuesto >80 %, próximos) |
| `danger` / `danger-soft` | problema, destructivo (vencidos, borrar) |
| `info` / `info-soft` | neutral-informativo (recordatorios, empresa) |
| `chart-1…8` | paleta de gráficas y categorías |

Compat shadcn: `card→surface`, `popover→elevated`, `muted(bg)→muted-faint`,
`muted-foreground→muted`, `border→line`, `ring` propio. Los primitivos `ui/*`
fueron ajustados a estos tokens.

## Dark mode

Diseñado, no invertido: charcoal verdoso profundo (`background`), superficies
escalonadas (`surface` → `elevated`), bordes visibles pero sutiles, primario
menta legible. Nunca negro absoluto.

## Tipografía y números

- Sans: Geist. Mono: Geist Mono (códigos, 2FA).
- Display: Space Grotesk (`font-display`) — voz de libro contable/terminal.
  Solo héroes y cifras grandes (Metric, landing h1, health score). Nunca cuerpo.
- **Cifras financieras siempre con `tnum`** (tabular-nums, tracking −0.01em).
- Jerarquía: `Metric` (label 13px muted + figura 28px semibold) para héroes;
  `CurrencyDisplay` (`value, currency, tone, signed`) para montos en tablas/listas;
  `FigureLabel` para contexto.
- Títulos página: `PageHeader` (h1 20px semibold + descripción + acciones).
  Secciones: `SectionHeader` (h2 14px).

## Superficies, radio, sombra, spacing

- Panel estándar: `rounded-lg border border-line bg-surface shadow-card`.
- Listas dentro de panel: `divide-y divide-soft` (no card-por-item).
- Radio: sm 6px / md 8px / lg 12px / xl 16px. Botones h-8 (sm h-7, xs h-6, lg h-9).
- Sombras con moderación: `shadow-card` (1px) y `shadow-pop` (popovers/dialogs).
- Contenido dashboard: `max-w-6xl`, `space-y-5`, `p-4 lg:p-6`.
- No todo es una card: métricas inline con divisores, listas, tablas y texto.

## Componentes (`src/components/finance/`)

`PageHeader, SectionHeader, Metric, FigureLabel, CurrencyDisplay, EmptyState,
LoadingBlock, FormField, NativeSelect, CreateDialog, ConfirmDelete,
ChartCard + chart-theme`. Reglas:

- Crear → `CreateDialog` (trigger + shell estándar). Borrar → `ConfirmDelete`.
- Formularios → `FormField` (label + error inline `role=alert` cerca del campo).
- Datos dinámicos en selects → `NativeSelect` (nativo estilizado, fiable).
- `CurrencyDisplay({value, signed})`: con `signed`, pasa el valor ya con signo
  (`income ? +monto : -monto`). Los montos en DB son positivos; el componente
  no infiere el signo del tono.
- Meses en gráficas/tablas: agrupar por clave `yyyy-MM` + `label` localizado y
  ordenar por clave. Ordenar labels localizados alfabéticamente rompe la
  cronología (bug real encontrado en dashboard, reportes, impuestos, proyectos).
- Filtros con opciones fijas: `NativeSelect` (el Select de base-ui no renderiza
  el texto del item seleccionado de forma fiable).
- Gráficas (recharts): una idea por gráfica, `ChartCard` + `chart-theme`
  (`C.*`, tooltip/ejes/grid compartidos), `empty` descriptivo, animación ≤800ms.

## Navegación

Sidebar agrupado (Principal / Planificación / Análisis / Espacio + Categorías,
Perfil de riesgo, Configuración abajo). Activo: `bg-primary-soft` + icono
`text-primary` + `aria-current="page"`. Header slim 52px: menú móvil, búsqueda
(`⌘K`/`Ctrl+K` → `CommandPalette`: páginas, crear, cambiar org, tema, salir),
notificaciones, tema. Contexto Personal/Empresa siempre visible en el
`OrgSwitcher` (chip) y en el título del dashboard.

## Salud financiera

Misma fórmula actual, ahora explicada: puntaje /100 + barra + 4 factores con
`+pts/max` (emergencia /40, deuda /20, ahorro /25, patrimonio /15) + línea de
qué significa y cómo subirlo.

## Motion

`sutil y rápida`: `animate-rise` (240ms, escalonado `stagger-1…4`) en páginas,
transiciones 150ms en hovers, charts ≤800ms. `prefers-reduced-motion` desactiva
todo globalmente.

## Responsive

Desktop-first respirable; móvil ciudadano de primera: tablas con columnas
progresivas, grids 1→2→3 col, calendario con próximos primero, header/sidebar
vía Sheet. Foco + labels en icon-buttons, `role` en progress/status/alert,
HTML semántico (`nav, main, section, dl, ul`), `:focus-visible` global con ring.

## Decisiones

- Verde pino profundo como primario (identidad propia, financiera, no Linear/Stripe).
- Se eliminaron `stats-cards, financial-health, smart-tips, activity-heatmap,
  recent-transactions` (lógica absorbida por el dashboard rediseñado, sin mocks).
- Sin dependencias nuevas: command palette y dialogs con shadcn/base-ui + Tailwind.
- Lint: la base ya fallaba en reglas `any`/efectos preexistentes; el rediseño no
  añade errores nuevos (tsc limpio).
