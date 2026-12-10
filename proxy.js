import { NextResponse } from "next/server";

/**
 * Quem já tem cookie de sessão vai direto para o painel, sem consultar o banco.
 * Assim a página inicial pode ser pré-renderizada como estática. Se a sessão
 * estiver expirada/inválida, o próprio /painel valida e manda para /login.
 */
export function proxy(request) {
  return NextResponse.redirect(new URL("/painel", request.url));
}

export const config = {
  // Precisa ser literal (analisado no build); mantenha igual a SESSION_COOKIE em models/session.js.
  matcher: [{ source: "/", has: [{ type: "cookie", key: "cf_session" }] }],
};
