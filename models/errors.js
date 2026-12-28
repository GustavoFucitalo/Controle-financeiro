export class AppError extends Error {
  constructor(message, { statusCode = 500, action, name = "AppError" } = {}) {
    super(message);
    // Nome fixo: em produção o nome das classes é minificado.
    this.name = name;
    this.statusCode = statusCode;
    this.action = action;
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      action: this.action,
      status_code: this.statusCode,
    };
  }
}

export class ValidationError extends AppError {
  constructor(
    message,
    action = "Corrija os dados enviados e tente novamente.",
  ) {
    super(message, { statusCode: 400, name: "ValidationError", action });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message, action) {
    super(message, {
      statusCode: 401,
      name: "UnauthorizedError",
      action,
    });
  }
}

/** Não há sessão válida: o navegador leva a pessoa ao login (ver lib/api.js). */
export class SessionExpiredError extends AppError {
  constructor() {
    super("Você precisa estar autenticado.", {
      statusCode: 401,
      name: "SessionExpiredError",
      action: "Faça login para continuar.",
    });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso não encontrado.") {
    super(message, {
      statusCode: 404,
      name: "NotFoundError",
      action: "Verifique se o item ainda existe.",
    });
  }
}

export class ConflictError extends AppError {
  constructor(message, action = "Use outro valor e tente novamente.") {
    super(message, {
      statusCode: 409,
      name: "ConflictError",
      action,
    });
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message, action = "Aguarde um pouco e tente de novo.") {
    super(message, {
      statusCode: 429,
      name: "TooManyRequestsError",
      action,
    });
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(
    message = "O serviço está temporariamente indisponível.",
    action = "Isso não é um problema com os seus dados. Tente novamente em alguns minutos.",
  ) {
    super(message, {
      statusCode: 503,
      name: "ServiceUnavailableError",
      action,
    });
  }
}
