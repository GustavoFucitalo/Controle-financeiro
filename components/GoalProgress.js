import { goalPercent } from "@/models/goal-kinds.js";
import { formatBRL } from "@/models/money.js";
import { GoalIcon } from "./Icon.js";

/** Nome, valores e barra de uma meta. `glow`: acende sob o mouse. */
export default function GoalProgress({ goal, glow = false }) {
  const percent = goalPercent(goal);
  return (
    <div className={glow ? "goal glow" : "goal"}>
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
