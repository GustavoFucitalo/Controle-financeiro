import { NextResponse } from "next/server";
import attemptLimit from "@/models/attempt-limit.js";
import { clientIp, readJson, withErrorHandler } from "@/models/controller.js";
import session, { SESSION_COOKIE, cookieOptions } from "@/models/session.js";
import user from "@/models/user.js";

// Cadastro de novo usuário (já inicia a sessão)
export const POST = withErrorHandler(async (request) => {
  await attemptLimit.registerSignup({ ip: clientIp(request) });
  const body = await readJson(request);
  const created = await user.create(body);
  const { token, expiresAt } = await session.create(created.id);

  const response = NextResponse.json(created, { status: 201 });
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  return response;
});
