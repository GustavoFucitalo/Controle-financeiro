/** Mensagens para respostas sem corpo JSON (ex.: timeout da hospedagem). */
const STATUS_MESSAGES = {
  401: "Sua sessão expirou. Faça login novamente.",
  404: "Não encontramos o que você procurava.",
  413: "Os dados enviados são grandes demais.",
  429: "Muitas tentativas seguidas. Aguarde um pouco e tente de novo.",
};

/** Chamada à API do próprio app a partir de componentes do navegador. */
export async function apiRequest(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      "Não foi possível falar com o servidor. Verifique sua conexão com a internet e tente novamente.",
    );
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));

  if (data.name === "SessionExpiredError") {
    window.location.replace("/login?sessao=expirada");
    // A página está saindo: quem chamou continua "salvando", sem mostrar erro.
    return new Promise(() => {});
  }
  if (!response.ok) {
    const message =
      data.message ??
      STATUS_MESSAGES[response.status] ??
      (response.status >= 500
        ? "O servidor está com instabilidade. Isso não é um problema com os seus dados; tente novamente em alguns minutos."
        : "Não foi possível concluir a operação.");
    // Junta a orientação ("o que fazer") quando a API enviar uma.
    throw new Error(data.action ? `${message} ${data.action}` : message);
  }
  return data;
}
