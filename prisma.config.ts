import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts" // niente .env qui, lo dai dagli script
  },
  datasource: { url: env("DATABASE_URL") },
});
