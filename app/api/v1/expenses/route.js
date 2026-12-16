import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import expense from "@/models/expense.js";

/** Gastos fixos + parcelas + avulsos do mês `?mes=AAAA-MM` (padrão: o mês atual). */
export const GET = withErrorHandler(async (request) => {
  const current = await requireUser();
  const month = new URL(request.url).searchParams.get("mes") ?? undefined;
  return NextResponse.json(await expense.listByUser(current.id, { month }));
});

export const POST = withErrorHandler(async (request) => {
  const current = await requireUser();
  const created = await expense.create(current.id, await readJson(request));
  return NextResponse.json(created, { status: 201 });
});
