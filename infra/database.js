import pg from "pg";

const globalForDb = globalThis;

function createPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("A variável de ambiente DATABASE_URL não está definida.");
  }

  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

  // BIGINT (valores em centavos) volta como string por padrão; convertemos para Number.
  pg.types.setTypeParser(pg.types.builtins.INT8, (value) => Number(value));

  return pool;
}

function getPool() {
  // Reaproveita o pool entre recarregamentos em desenvolvimento.
  if (!globalForDb.__pgPool) {
    globalForDb.__pgPool = createPool();
  }
  return globalForDb.__pgPool;
}

async function query(text, values) {
  return getPool().query(text, values);
}

const database = { query, getPool };

export default database;
