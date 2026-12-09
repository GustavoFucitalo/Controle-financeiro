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
  constructor(message = "Você precisa estar autenticado.") {
    super(message, {
      statusCode: 401,
      name: "UnauthorizedError",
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
  constructor(message) {
    super(message, {
      statusCode: 409,
      name: "ConflictError",
      action: "Use outro valor e tente novamente.",
    });
  }
}
