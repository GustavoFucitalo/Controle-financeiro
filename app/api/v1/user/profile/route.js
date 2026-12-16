import { NextResponse } from "next/server";
import { requireUser, updateProfile } from "@/models/authentication.js";
import { clientIp, readJson, withErrorHandler } from "@/models/controller.js";

/** Altera nome e e-mail. Trocar o e-mail exige a senha. */
export const PATCH = withErrorHandler(async (request) => {
  const current = await requireUser();
  const updated = await updateProfile(current, await readJson(request), {
    ip: clientIp(request),
  });
  return NextResponse.json(updated);
});
