import { defineConfig } from "vitest/config";
import path from "node:path";
import fs from "node:fs";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  // « server-only » interdit l'import côté navigateur ; dans les tests (Node), il ne fait rien.
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/helpers/server-only-stub.ts") } },
  test: {
    include: ["tests/core/**/*.test.ts", "tests/integration/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/global-setup.ts"],
    // Les tests d'intégration partagent la base de test : un fichier à la fois.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.DATABASE_URL_TEST ?? "",
      DATABASE_OWNER_URL: process.env.DATABASE_OWNER_URL_TEST ?? "",
      APP_URL: "http://localhost:3000",
      NODE_ENV: "test",
    },
  },
});
