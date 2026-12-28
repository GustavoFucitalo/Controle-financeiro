import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";

/** Renda, gastos e sobra dos próximos meses (ver models/projection.js). */
export default function Projection({ projection }) {
  const { months, estimateCents } = projection;
  if (months.every((m) => m.incomeCents === 0)) return null;

  const firstShort = months.find((m) => m.balanceCents < 0);

  return (
    <section className="card">
      <h2>Próximos {months.length} meses</h2>
      {firstShort ? (
        <p className="projection-alert">
          Se nada mudar, em <strong>{formatMonthBR(firstShort.month)}</strong>{" "}
          vão faltar <strong>{formatBRL(-firstShort.balanceCents)}</strong>.
          Reduzir gastos ou guardar uma parte antes ajuda a cobrir a diferença.
        </p>
      ) : (
        <p className="highlight">
          Se nada mudar, a renda cobre os gastos em todos esses meses.
        </p>
      )}
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Mês</th>
              <th>Sobra</th>
              <th>Renda</th>
              <th>Fixos</th>
              <th>Parcelas</th>
              <th>Avulsos*</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month} className={m.balanceCents < 0 ? "over" : ""}>
                <td>{formatMonthBR(m.month)}</td>
                <td>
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
      <p className="muted small">
        {estimateCents > 0
          ? `* Estimativa de ${formatBRL(estimateCents)} por mês, com base nos avulsos já lançados. Se a fatura já passou disso, vale o valor da fatura.`
          : "* Ainda não há avulsos lançados para estimar. Conforme você lançar, a projeção fica mais realista."}
      </p>
    </section>
  );
}
