import "dotenv/config"

// Plain object instead of `defineConfig` from "prisma/config": the CLI accepts
// a default export, and this keeps the runtime image free of the config
// package's dependency tree (needed for `docker compose exec ... prisma`).
const config = {
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
}

export default config
