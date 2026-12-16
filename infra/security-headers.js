/**
 * Cabeçalhos de segurança (ver next.config.mjs). O HSTS fica por conta da
 * hospedagem, que é quem cuida do HTTPS.
 */
export function securityHeaders({ dev = false } = {}) {
  const csp = [
    "default-src 'self'",
    // 'unsafe-inline': o Next usa scripts inline, e nonce exigiria abrir mão das
    // páginas estáticas. O 'unsafe-eval' é só para as ferramentas do `next dev`.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // O navegador só conversa com o próprio app: nada é enviado a terceiros.
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Nenhum site pode exibir o app dentro de uma página dele.
    "frame-ancestors 'none'",
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
  ];
}
