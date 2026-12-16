import { NextResponse } from "next/server";
import { changePassword, requireUser } from "@/models/authentication.js";
import { clientIp, readJson, withErrorHandler } from "@/models/controller.js";
import { cookieOptions, SESSION_COOKIE } from "@/models/session.js";

/** Troca a senha e encerra as sessões, menos a deste aparelho (que é nova). */
export const PATCH = withErrorHandler(async (request) => {
  const current = await requireUser();
  const { token, expiresAt } = await changePassword(
    current,
    await readJson(request),
    { ip: clientIp(request) },
  );

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  return response;
});
