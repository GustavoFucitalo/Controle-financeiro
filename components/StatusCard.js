import Link from "next/link";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

/** O recado principal do mês e para onde ir. */
function pickMessage({ analysis, projection }) {
  const { incomeCents, balanceCents, status, month } = analysis;
  const report = { href: "/painel/relatorios", action: "Ver relatório" };

  if (incomeCents <= 0) {
    return {
      tone: "warning",
      title: "Comece pela sua renda",
      text: "Com ela, mostramos quanto sobra e o que vem pela frente.",
      href: "/painel/transacoes",
      action: "Informar renda",
    };
  }
  if (balanceCents < 0) {
    return {
      tone: "critical",
      title: "Vamos ajustar o rumo",
      text: `Os gastos passam da renda em ${formatBRL(-balanceCents)} em ${formatMonthBR(month)}.`,
      href: "/painel/orcamento",
      action: "Ver sugestões",
    };
  }
  const short = projection.months.find((m) => m.balanceCents < 0);
  if (short) {
    return {
      tone: "warning",
      title: `Prepare-se para ${formatMonthBR(short.month)}`,
      text: `Se nada mudar, vão faltar ${formatBRL(-short.balanceCents)}. Dá para se organizar desde já.`,
      ...report,
    };
  }
  if (status.level === "saudavel") {
    return {
      tone: "good",
      title: "Você está no caminho certo!",
      text: `Seus gastos cabem na renda e sobram ${formatBRL(balanceCents)} em ${formatMonthBR(month)}.`,
      ...report,
    };
  }
  return {
    tone: "warning",
    title: "Quase lá",
    text: "As contas fecham no azul, mas ainda há o que ajustar.",
    href: "/painel/orcamento",
    action: "Ver sugestões",
  };
}

export default function StatusCard({ analysis, projection }) {
  const message = pickMessage({ analysis, projection });
  return (
    <section className={`card status-card ${message.tone}`}>
      <Icon name="trend" size={44} />
      <h2>{message.title}</h2>
      <p>{message.text}</p>
      <Link className="btn primary" href={message.href}>
        {message.action} →
      </Link>
    </section>
  );
}
