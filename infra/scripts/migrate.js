import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { runner } from "node-pg-migrate";

if (!process.env.DATABASE_URL && existsSync(".env.development")) {
  process.loadEnvFile(".env.development");
}

// Migrations usam a conexão direta (sem pooler) quando disponível, como a
// DATABASE_URL_UNPOOLED do Neon: o pooler não mantém os locks de sessão.
const databaseUrl =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!databaseUrl && process.env.VERCEL_ENV === "preview") {
  // Previews (um por PR) não têm banco configurado. Não usamos o banco de
  // produção neles: as migrations do PR seriam aplicadas antes do merge.
  console.warn(
    "⚠️ Preview da Vercel sem DATABASE_URL: migrations ignoradas. O build continua, mas as páginas que usam o banco não funcionam neste preview.",
  );
  process.exit(0);
}

if (!databaseUrl) {
  console.error(
    "❌ DATABASE_URL não definida. Configure-a nas variáveis de ambiente (na Vercel: Settings → Environment Variables).",
  );
  process.exit(1);
}

const migrations = await runner({
  databaseUrl,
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
