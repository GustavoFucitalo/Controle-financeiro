import { NextResponse } from "next/server";
import {
  AppError,
  ConflictError,
  ServiceUnavailableError,
  ValidationError,
} from "./errors.js";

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
        if (error.statusCode >= 500) console.error(rawError);
        return NextResponse.json(error.toJSON(), { status: error.statusCode });
      }

      console.error(rawError);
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
const SCHEMA_CODES = new Set(["42P01", "42703"]); // tabela/coluna inexistente
const INVALID_DATA_CODES = new Set([
  "22001", // texto longo demais
  "22003", // número fora do intervalo
  "22P02", // formato inválido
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
    String(error?.message ?? "").includes("DATABASE_URL")
  ) {
    return new ServiceUnavailableError(
      "Não conseguimos nos conectar ao banco de dados agora.",
    );
  }
  return null;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
