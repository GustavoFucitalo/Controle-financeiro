import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import goal from "@/models/goal.js";

export const GET = withErrorHandler(async () => {
  const current = await requireUser();
  return NextResponse.json(await goal.listByUser(current.id));
});

export const POST = withErrorHandler(async (request) => {
  const current = await requireUser();
  const created = await goal.create(current.id, await readJson(request));
  return NextResponse.json(created, { status: 201 });
});
