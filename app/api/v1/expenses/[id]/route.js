import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import expense, { assertUuid } from "@/models/expense.js";

export const PATCH = withErrorHandler(async (request, { params }) => {
  const current = await requireUser();
  const { id } = await params;
  assertUuid(id);
  return NextResponse.json(
    await expense.update(current.id, id, await readJson(request)),
  );
});

export const DELETE = withErrorHandler(async (_request, { params }) => {
  const current = await requireUser();
  const { id } = await params;
  assertUuid(id);
  await expense.remove(current.id, id);
  return new NextResponse(null, { status: 204 });
});
