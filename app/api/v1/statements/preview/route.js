import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import importer from "@/models/importer.js";

/** Lê a fatura do cartão e devolve os itens para revisão, sem salvar nada. */
export const POST = withErrorHandler(async (request) => {
  const current = await requireUser();
  return NextResponse.json(
    await importer.preview(current.id, await readJson(request)),
  );
});
