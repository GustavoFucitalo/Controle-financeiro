import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const exclude = ["node_modules/**", ".next/**"];

export default defineConfig({
  resolve: {
    // Mesmo alias do jsconfig.json ("@/models/...").
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    projects: [
      {
        // Regras puras: rápidos e sem Docker.
        extends: true,
        test: {
          name: "unit",
          include: ["**/*.test.js"],
          exclude: [...exclude, "**/*.integration.test.js"],
        },
      },
      {
        // Usam um PostgreSQL de verdade, em um banco só de testes.
        extends: true,
        test: {
          name: "integration",
          include: ["**/*.integration.test.js"],
          exclude,
          globalSetup: "./infra/scripts/setup-test-database.js",
        },
      },
    ],
  },
});
