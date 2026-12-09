import { NextResponse } from "next/server";
import { AppError } from "./errors.js";

/** Envolve um route handler e converte erros em respostas JSON padronizadas. */
export function withErrorHandler(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return NextResponse.json(error.toJSON(), { status: error.statusCode });
      }
      console.error(error);
      return NextResponse.json(
        {
          name: "InternalServerError",
          message: "Ocorreu um erro inesperado.",
          action: "Tente novamente em instantes.",
          status_code: 500,
        },
        { status: 500 },
      );
    }
  };
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
