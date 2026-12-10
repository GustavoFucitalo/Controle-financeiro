import { NextResponse } from "next/server";

// Mantenha igual a SESSION_COOKIE em models/session.js (o proxy não importa
// models/ para não puxar o acesso ao banco para o bundle dele).
const SESSION_COOKIE = "cf_session";

/**
 * Quem já tem cookie de sessão vai direto para o painel, sem consultar o banco.
 * Assim a página inicial, o login e o cadastro podem ser pré-renderizados como
 * estáticos.
 *
 * Se o cookie for inválido ou expirado, o /painel percebe e manda para
 * /login?sessao=expirada. Nesse caso o login é exibido e o cookie é apagado,
 * para não ficar em loop entre /login e /painel.
 */
export function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname === "/login" && searchParams.get("sessao") === "expirada") {
    const response = NextResponse.next();
    response.cookies.set(SESSION_COOKIE, "", {
      path: "/",
      expires: new Date(0),
    });
    return response;
  }

  return NextResponse.redirect(new URL("/painel", request.url));
}

export const config = {
  // Precisa ser literal (analisado no build).
  matcher: [
    { source: "/", has: [{ type: "cookie", key: "cf_session" }] },
    { source: "/login", has: [{ type: "cookie", key: "cf_session" }] },
    { source: "/cadastro", has: [{ type: "cookie", key: "cf_session" }] },
  ],
};
