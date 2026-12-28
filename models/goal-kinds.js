/** Tipos de meta: só mudam o ícone. Sem dependências de servidor. */
export const GOAL_KINDS = {
  reserva: "Reserva de emergência",
  viagem: "Viagem",
  casa: "Casa",
  carro: "Carro",
  estudos: "Estudos",
  outro: "Outro",
};

/** Quanto da meta já foi juntado, de 0 a 100 (inteiro, sem arredondar para cima). */
export const goalPercent = ({ saved_cents, target_cents }) =>
  Math.min(100, Math.floor((saved_cents * 100) / target_cents));
