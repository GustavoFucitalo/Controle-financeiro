import { NextResponse } from "next/server";
import { requireUser } from "@/models/authentication.js";
import { readJson, withErrorHandler } from "@/models/controller.js";
import { parseToCents } from "@/models/money.js";
import user from "@/models/user.js";

export const GET = withErrorHandler(async () => {
  return NextResponse.json(await requireUser());
});

// Atualiza o salário / renda mensal
export const PATCH = withErrorHandler(async (request) => {
  const current = await requireUser();
  const { monthly_income } = await readJson(request);
  const cents = parseToCents(monthly_income, {
    field: "salário",
    allowZero: true,
  });
  return NextResponse.json(await user.updateIncome(current.id, cents));
});
