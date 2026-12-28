import { goalPercent } from "@/models/goal-kinds.js";
import { formatBRL } from "@/models/money.js";
import { GoalIcon } from "./Icon.js";

/** Nome, valores e barra de uma meta. */
export default function GoalProgress({ goal }) {
  const percent = goalPercent(goal);
  return (
    <div className="goal">
      <GoalIcon kind={goal.kind} />
      <div className="goal-body">
        <strong>{goal.name}</strong>
        <span className="small muted">
          {formatBRL(goal.saved_cents)} de {formatBRL(goal.target_cents)}
        </span>
        <div className="goal-line">
          <div className="bar-track">
            <div className="bar-fill ok" style={{ width: `${percent}%` }} />
          </div>
          <span>{percent}%</span>
        </div>
      </div>
    </div>
  );
}
