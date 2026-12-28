import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import { groupByBalance } from "@/models/projection.js";

const monthName = (month) => formatMonthBR(month).split(" de ")[0];

/** "janeiro a março"; com o ano só se os meses mostrados passam de um ano ao outro. */
function periodLabel({ start, end }, withYear) {
  const format = withYear ? formatMonthBR : monthName;
  return start === end ? format(start) : `${format(start)} a ${format(end)}`;
}

/** Sobra dos próximos meses, juntando os seguidos que são iguais. */
export default function Projection({ projection }) {
  const { months, estimateCents } = projection;
  if (months.every((m) => m.incomeCents === 0)) return null;

  const firstShort = months.find((m) => m.balanceCents < 0);
  // Só é "a partir de" se a falta continua até o fim; senão, é um mês ou outro.
  const keepsShort =
    firstShort &&
    months.slice(months.indexOf(firstShort)).every((m) => m.balanceCents < 0);
  const periods = groupByBalance(months);
  const withYear =
    months[0].month.slice(0, 4) !== months.at(-1).month.slice(0, 4);
  const top = Math.max(...periods.map((p) => Math.abs(p.balanceCents)), 1);

  return (
    <section className="card">
      <h2>
        {firstShort
          ? `${keepsShort ? "A partir de" : "Em"} ${formatMonthBR(firstShort.month)}, vai faltar dinheiro`
          : `Sua renda cobre os próximos ${months.length} meses`}
      </h2>
      <p className="muted">
        {firstShort
          ? "Se nada mudar. Reduzir gastos ou guardar uma parte antes ajuda a cobrir a diferença."
          : "Se nada mudar na renda e nos gastos."}
      </p>

      <ul className="periods">
        {periods.map((p) => {
          const short = p.balanceCents < 0;
          return (
            <li key={p.start} className={short ? "short" : ""}>
              <span className="period-name">{periodLabel(p, withYear)}</span>
              <span className="period-track" aria-hidden="true">
                <span
                  style={{
                    width: `${(Math.abs(p.balanceCents) * 100) / top}%`,
                  }}
                />
              </span>
              <span className="period-value">
                {short ? "Faltam" : "Sobram"}{" "}
                <strong>{formatBRL(Math.abs(p.balanceCents))}</strong>
                {p.start !== p.end && " por mês"}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="muted small periods-note">
        {estimateCents > 0
          ? `Inclui uma estimativa de ${formatBRL(estimateCents)} por mês em avulsos, com base no que você já lançou.`
          : "Ainda não há avulsos lançados para estimar. Conforme você lançar, a projeção fica mais realista."}
      </p>
      <details className="disclosure more">
        <summary className="btn ghost small">Ver mês a mês</summary>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Mês</th>
                <th>Sobra</th>
                <th>Renda</th>
                <th>Fixos</th>
                <th>Parcelas</th>
                <th>Avulsos</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td>{formatMonthBR(m.month)}</td>
                  <td className={m.balanceCents < 0 ? "negative" : ""}>
                    <strong>{formatBRL(m.balanceCents)}</strong>
                  </td>
                  <td>{formatBRL(m.incomeCents)}</td>
                  <td>{formatBRL(m.fixedCents)}</td>
                  <td>{formatBRL(m.installmentCents)}</td>
                  <td>{formatBRL(m.oneOffCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
