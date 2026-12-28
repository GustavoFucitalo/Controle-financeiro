import { NextResponse } from "next/server";
import {
  AppError,
  ConflictError,
  ServiceUnavailableError,
  ValidationError,
} from "./errors.js";

/**
 * Registra o erro sem os dados do usuário. A mensagem original fica de fora
 * porque pode repetir o que foi digitado ou enviado em um arquivo; o código do
 * erro e o caminho no código bastam para investigar.
 */
function logError(error) {
  const stack = String(error?.stack ?? "")
    .split("\n")
    .filter((line) => /^\s+at /.test(line))
    .join("\n");
  console.error(
    `[erro] ${error?.name ?? "Error"} ${error?.code ?? ""}`.trimEnd() +
      (stack && `\n${stack}`),
  );
}

/** Envolve um route handler e converte erros em respostas JSON padronizadas. */
export function withErrorHandler(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (rawError) {
      const error =
        rawError instanceof AppError ? rawError : translate(rawError);

      if (error) {
        // Erros de infraestrutura também vão para o log (ex.: Vercel → Logs).
        if (error.statusCode >= 500) logError(rawError);
        return NextResponse.json(error.toJSON(), { status: error.statusCode });
      }

      logError(rawError);
      return NextResponse.json(
        {
          name: "InternalServerError",
          message: "Ocorreu um erro inesperado no servidor.",
          action:
            "Isso não é um problema com os seus dados. Tente novamente em instantes.",
          status_code: 500,
        },
        { status: 500 },
      );
    }
  };
}

// Códigos de erro do PostgreSQL / Node: https://www.postgresql.org/docs/current/errcodes-appendix.html
const CONNECTION_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "EAI_AGAIN",
  "28P01", // senha inválida
  "28000", // autorização inválida
  "3D000", // banco não existe
  "53300", // conexões demais
  "57P01", // servidor encerrou a conexão
  "57P03", // servidor ainda iniciando
]);
// O pool e o driver não dão código a estes erros.
const CONNECTION_MESSAGE =
  /DATABASE_URL|timeout exceeded when trying to connect|Connection terminated/;
const SCHEMA_CODES = new Set(["42P01", "42703"]); // tabela/coluna inexistente
const INVALID_DATA_CODES = new Set([
  "22001", // texto longo demais
  "22003", // número fora do intervalo
  "22007", // data em formato inválido
  "22008", // data fora do intervalo
  "22009", // idem
  "22P02", // formato inválido
  "22P05", // caractere que o banco não aceita
  "22021", // idem
  "23502", // campo obrigatório vazio
  "23514", // regra de validação do banco
]);

/** Traduz erros conhecidos de banco/infra em erros com mensagem amigável. */
function translate(error) {
  const code = error?.code;

  if (code === "23505") {
    return String(error.constraint ?? "").includes("email")
      ? new ConflictError(
          "Este e-mail já está cadastrado.",
          "Se a conta é sua, use a opção Entrar. Se não, cadastre outro e-mail.",
        )
      : new ConflictError("Esse registro já existe.");
  }
  if (INVALID_DATA_CODES.has(code)) {
    return new ValidationError(
      "Algum dos dados enviados está em um formato inválido ou é grande demais.",
      "Revise os campos preenchidos e tente novamente.",
    );
  }
  if (SCHEMA_CODES.has(code)) {
    return new ServiceUnavailableError(
      "O sistema está sendo atualizado e ainda não está pronto.",
    );
  }
  if (
    CONNECTION_CODES.has(code) ||
    CONNECTION_MESSAGE.test(String(error?.message ?? ""))
  ) {
    return new ServiceUnavailableError(
      "Não conseguimos nos conectar ao banco de dados agora.",
    );
  }
  return null;
}

export async function readJson(request) {
  try {
    const body = await request.json();
    return body !== null && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

/**
 * IP de quem fez a requisição. Na Vercel este cabeçalho é preenchido pela
 * plataforma, e o visitante não consegue falsificá-lo.
 */
export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0].trim() || "desconhecido";
}
