import pg from "pg";

const globalForDb = globalThis;

function createPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("A variável de ambiente DATABASE_URL não está definida.");
  }

  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    // Banco fora do ar: responde com erro em vez de deixar a página esperando.
    connectionTimeoutMillis: 10_000,
  });
  // O banco pode derrubar uma conexão parada (reinício, hibernação). O pool já a
  // descarta; sem este aviso, o erro ficaria sem tratamento e iria inteiro ao log.
  pool.on("error", (error) => {
    console.error(`[banco] conexão perdida ${error.code ?? ""}`.trimEnd());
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

/**
 * O PostgreSQL repete valores das linhas nos detalhes do erro (ex.: o nome de um
 * gasto). Eles são apagados aqui, antes que o erro chegue a algum log.
 */
function removeRowData(error) {
  for (const field of ["detail", "where", "internalQuery"]) {
    if (error?.[field]) error[field] = undefined;
  }
  return error;
}

async function query(text, values) {
  try {
    return await getPool().query(text, values);
  } catch (error) {
    throw removeRowData(error);
  }
}

const database = { query, getPool };

export default database;
