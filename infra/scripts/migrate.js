import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { runner } from "node-pg-migrate";

if (!process.env.DATABASE_URL && existsSync(".env.development")) {
  process.loadEnvFile(".env.development");
}

const migrations = await runner({
  databaseUrl: process.env.DATABASE_URL,
  dir: resolve("infra", "migrations"),
  direction: "up",
  migrationsTable: "pgmigrations",
  verbose: false,
  log: () => {},
});

console.log(
  migrations.length
    ? `✅ ${migrations.length} migration(s) aplicada(s): ${migrations.map((m) => m.name).join(", ")}`
    : "✅ Banco de dados já está atualizado.",
);
