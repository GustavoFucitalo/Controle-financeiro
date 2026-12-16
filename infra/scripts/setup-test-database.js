import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { runner } from "node-pg-migrate";
import pg from "pg";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/**
 * Prepara o banco dos testes de integração (globalSetup do Vitest): recria o
 * banco "<nome>_test" do zero e aplica todas as migrations. O banco de
 * desenvolvimento, no mesmo servidor, não é alterado.
 */
export default async function setup() {
  if (!process.env.DATABASE_URL && existsSync(".env.development")) {
    process.loadEnvFile(".env.development");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("A variável de ambiente DATABASE_URL não está definida.");
  }

  const serverUrl = process.env.DATABASE_URL;
  const testUrl = new URL(serverUrl);
  // O banco de testes é apagado a cada execução: nunca em um servidor remoto.
  if (!LOCAL_HOSTS.includes(testUrl.hostname)) {
    throw new Error("Os testes de integração só rodam em um banco local.");
  }
  testUrl.pathname += "_test";
  const testDatabase = pg.escapeIdentifier(
    decodeURIComponent(testUrl.pathname.slice(1)),
  );

  const client = new pg.Client({ connectionString: serverUrl });
  await client.connect();
  try {
    await client.query(`DROP DATABASE IF EXISTS ${testDatabase} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${testDatabase}`);
  } finally {
    await client.end();
  }

  await runner({
    databaseUrl: testUrl.href,
    dir: resolve("infra", "migrations"),
    direction: "up",
    migrationsTable: "pgmigrations",
    verbose: false,
    log: () => {},
  });

  // Os processos dos testes herdam esta variável (ver infra/database.js).
  process.env.DATABASE_URL = testUrl.href;
}
