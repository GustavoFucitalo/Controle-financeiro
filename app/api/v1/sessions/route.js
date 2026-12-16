import { NextResponse } from "next/server";
import { verifyCredentials } from "@/models/authentication.js";
import { clientIp, readJson, withErrorHandler } from "@/models/controller.js";
import session, { SESSION_COOKIE, cookieOptions } from "@/models/session.js";

// Login
export const POST = withErrorHandler(async (request) => {
  const { email, password } = await readJson(request);
  const authenticated = await verifyCredentials(email, password, {
    ip: clientIp(request),
  });
  const { token, expiresAt } = await session.create(authenticated.id);

  const response = NextResponse.json(authenticated, { status: 201 });
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  return response;
});

// Logout
export const DELETE = withErrorHandler(async (request) => {
  await session.remove(request.cookies.get(SESSION_COOKIE)?.value);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(new Date(0)));
  return response;
});
