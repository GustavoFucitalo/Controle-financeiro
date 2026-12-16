import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import importer from "@/models/importer.js";

/** Importa os itens escolhidos da fatura do cartão. */
export const POST = withErrorHandler(async (request) => {
  const current = await requireUser();
  return NextResponse.json(
    await importer.importItems(current.id, await readJson(request)),
    { status: 201 },
  );
});
