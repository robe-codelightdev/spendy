import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/shared/infrastructure/db/schema.ts",
  out: "./src/shared/infrastructure/db/migrations",
  schemaFilter: ["public"],
  dbCredentials: {
    url: process.env.DIRECT_URL!,
  },
});
