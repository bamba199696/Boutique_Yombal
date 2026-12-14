import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vitest/config";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

/** Essais de l'agent avec le vrai modèle (clé ANTHROPIC_API_KEY dans .env) : npm run eval:agent. */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src"), "server-only": path.resolve(import.meta.dirname, "tests/helpers/server-only-stub.ts") } },
  test: {
    include: ["tests/eval/**/*.eval.ts"],
    environment: "node",
    globalSetup: ["tests/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 180_000,
    env: {
      DATABASE_URL: process.env.DATABASE_URL_TEST ?? "",
      DATABASE_OWNER_URL: process.env.DATABASE_OWNER_URL_TEST ?? "",
      APP_URL: "http://localhost:3000",
      NODE_ENV: "test",
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ?? "",
    },
  },
});
