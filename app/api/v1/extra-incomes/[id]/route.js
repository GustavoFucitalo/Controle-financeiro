import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { withErrorHandler } from "@/models/controller.js";
import extraIncome from "@/models/extra-income.js";

export const DELETE = withErrorHandler(async (_request, { params }) => {
  const current = await requireUser();
  const { id } = await params;
  await extraIncome.remove(current.id, id);
  return new NextResponse(null, { status: 204 });
});
