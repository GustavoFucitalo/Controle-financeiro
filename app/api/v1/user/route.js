import { NextResponse } from "next/server";
import { deleteAccount, requireUser } from "@/models/authentication.js";
import { validateBudget } from "@/models/budget.js";
import { clientIp, readJson, withErrorHandler } from "@/models/controller.js";
import { ValidationError } from "@/models/errors.js";
import { parseToCents } from "@/models/money.js";
import { cookieOptions, SESSION_COOKIE } from "@/models/session.js";
import user from "@/models/user.js";

export const GET = withErrorHandler(async () => {
  return NextResponse.json(await requireUser());
});

// Atualiza o salário / renda mensal e/ou a divisão da renda (ex.: 50/30/20)
export const PATCH = withErrorHandler(async (request) => {
  const current = await requireUser();
  const body = (await readJson(request)) ?? {};
  const hasIncome = body.monthly_income !== undefined;
  const hasBudget = body.budget !== undefined;

  if (!hasIncome && !hasBudget) {
    throw new ValidationError(
      "Nada para atualizar.",
      "Envie o salário (monthly_income) ou a divisão da renda (budget).",
    );
  }

  // Valida tudo antes de gravar, para não salvar só metade.
  const cents = hasIncome
    ? parseToCents(body.monthly_income, { field: "salário", allowZero: true })
    : null;
  const budget = hasBudget ? validateBudget(body.budget) : null;

  let updated = current;
  if (hasIncome) updated = await user.updateIncome(current.id, cents);
  if (hasBudget) updated = await user.updateBudget(current.id, budget);
  return NextResponse.json(updated);
});

/** Apaga a conta e todos os dados. Exige a senha no corpo da requisição. */
export const DELETE = withErrorHandler(async (request) => {
  const current = await requireUser();
  const { password } = await readJson(request);
  await deleteAccount(current, password, { ip: clientIp(request) });

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(new Date(0)));
  return response;
});
