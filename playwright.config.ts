import { defineConfig } from "@playwright/test";

const PORT = 3100;
const E2E_ENV = {
  DATABASE_URL: "postgres://yombal_app:yombal_app@localhost:5432/yombal_e2e",
  DATABASE_OWNER_URL: "postgres://yombal_owner:yombal_owner@localhost:5432/yombal_e2e",
  APP_URL: `http://localhost:${PORT}`,
  MAIL_DIR: ".mail-e2e",
  SMTP_URL: "",
  // Faux PayDunya local (tests/e2e/fake-paydunya.ts) et clé maître de test pour chiffrer les clés marchand.
  PAYDUNYA_BASE_URL: "http://127.0.0.1:4010/v1",
  SECRETS_KEY: "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
  // Faux Meta (tests/e2e/fake-meta.ts) et faux modèle (tests/e2e/fake-model.ts) pour l'agent WhatsApp.
  WHATSAPP_GRAPH_BASE_URL: "http://127.0.0.1:4020",
  WHATSAPP_APP_SECRET: "e2e-meta-app-secret",
  WHATSAPP_VERIFY_TOKEN: "e2e-verify-token",
  ANTHROPIC_BASE_URL: "http://127.0.0.1:4030",
  ANTHROPIC_API_KEY: "e2e-fake-key",
  // Tous les parcours s'inscrivent depuis la même adresse locale.
  SIGNUPS_PER_IP_PER_HOUR: "1000",
};
Object.assign(process.env, E2E_ENV);

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  workers: 1,
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, channel: "chrome", locale: "fr-FR", trace: "retain-on-failure" },
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    env: { ...E2E_ENV, NODE_ENV: "production" },
    timeout: 120_000,
  },
});
