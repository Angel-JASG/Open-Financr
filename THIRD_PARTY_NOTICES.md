# Third-Party Notices

Open Financr is distributed under **AGPL-3.0-or-later**. It bundles and depends on
third-party software under their own licenses. This file lists every direct
dependency and every dependency whose license is not a simple permissive
(MIT/ISC/BSD/Apache-2.0) license.

Versions are pinned in `package-lock.json`. To regenerate the full transitive
list: `npm ls --all` and review the `license` field of each package.

## Runtime dependencies

| Component | License | Purpose |
|---|---|---|
| `next` | MIT | React framework |
| `react`, `react-dom` | MIT | UI runtime |
| `@base-ui/react` | MIT | Accessible UI primitives |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | MIT | Drag and drop |
| `bcryptjs` | MIT | Password hashing |
| `class-variance-authority` | Apache-2.0 | Component variants |
| `clsx`, `tailwind-merge` | MIT | Class name utilities |
| `date-fns` | MIT | Date utilities |
| `dotenv` | BSD-2-Clause | Environment loading |
| `jspdf`, `jspdf-autotable` | MIT | PDF export |
| `lucide-react` | ISC | Icons |
| `next-auth` | ISC | Authentication |
| `next-themes` | MIT | Theme switching |
| `@prisma/client`, `@prisma/adapter-pg` | Apache-2.0 | ORM client and PostgreSQL driver |
| `qrcode` | MIT | TOTP QR codes |
| `recharts` | MIT | Charts |
| `sonner` | MIT | Toasts |
| `tw-animate-css` | MIT | CSS animations |
| `zod` | MIT | Schema validation |

## Build and development dependencies

| Component | License | Purpose |
|---|---|---|
| `tailwindcss`, `@tailwindcss/postcss` | MIT | Styling |
| `prisma` | Apache-2.0 | Migration and client generation CLI (tooling image) |
| `typescript` | Apache-2.0 | Type checking |
| `eslint`, `eslint-config-next` | MIT | Linting |
| `vitest` | MIT | Unit and integration tests |
| `@playwright/test` | Apache-2.0 | End-to-end tests |
| `tsx` | MIT | Running TypeScript scripts |
| `shadcn` | MIT | Component CLI (development only) |

## Components with non-permissive or attribution licenses

| Component | License | Obligation |
|---|---|---|
| `sharp` and `@img/sharp-libvips-*` | `Apache-2.0 AND LGPL-3.0-or-later` | Bundled in the Docker image for image optimization. The LGPL requires this notice and the ability to replace the library. Source: <https://github.com/lovell/sharp> and <https://github.com/libvips/libvips>. |
| `lightningcss` and its platform binaries | MPL-2.0 | Build-time CSS transformation. File-level copyleft; not modified. Source: <https://github.com/parcel-bundler/lightningcss>. |
| `axe-core` | MPL-2.0 | Accessibility linting (development). Source: <https://github.com/dequelabs/axe-core>. |
| `caniuse-lite` | CC-BY-4.0 | Browser compatibility data (build). Attribution required. Source: <https://github.com/browserslist/caniuse-lite>. |
| `pako` | `MIT AND Zlib` | PDF compression dependency. |
| `tslib` | 0BSD | TypeScript runtime helpers. |

## Fonts

The app self-hosts the following fonts through `next/font/google`. They are
distributed under the **SIL Open Font License 1.1**, which requires including the
license text and copyright notice:

| Font | Author | License |
|---|---|---|
| Geist, Geist Mono | Vercel | SIL OFL 1.1 |
| Space Grotesk | Florian Karsten | SIL OFL 1.1 |

The full OFL text is available at <https://openfontlicense.org>.

## Trademarks

Product names, logos and brands referenced in demo data (for example bank or
service names) belong to their respective owners. Their use is descriptive, does
not imply affiliation or endorsement, and can be replaced by operators.

## Reporting

If you believe a component is missing from this notice, open an issue or email
**teamalpyr@gmail.com**.
