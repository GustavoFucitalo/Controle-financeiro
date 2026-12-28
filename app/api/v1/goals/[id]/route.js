import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import goal from "@/models/goal.js";

export const PUT = withErrorHandler(async (request, { params }) => {
  const current = await requireUser();
  const { id } = await params;
  return NextResponse.json(
    await goal.update(current.id, id, await readJson(request)),
  );
});

export const DELETE = withErrorHandler(async (_request, { params }) => {
  const current = await requireUser();
  const { id } = await params;
  await goal.remove(current.id, id);
  return new NextResponse(null, { status: 204 });
});
