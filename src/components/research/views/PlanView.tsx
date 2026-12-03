import type { Project } from "@/lib/research/types";

/* ── plan: question → hypotheses → experiments ─────────────────────────── */
export function PlanView({ project, onOpenSource }: { project: Project; onOpenSource: (id: string) => void }) {
  const plan = project.plan;
  if (!plan) return <div className="ph-view ph-empty"><p>The plan appears once the map is done.</p></div>;
  const hy = plan.hypotheses.map((h, i) => ({ ...h, y: 150 + i * (300 / Math.max(1, plan.hypotheses.length - 1)) }));
  const ex = plan.experiments.map((e, i) => ({ ...e, y: 70 + i * (460 / Math.max(1, plan.experiments.length - 1)) }));
  const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
  return (
    <div className="ph-view ph-plan">
      <svg viewBox="0 0 900 600" className="ph-svg">
        {hy.map((h, i) => (
          <path key={h.id} d={curve(110, 300, 380, h.y)} className="ph-arc h" pathLength={1} style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
        {ex.map((e, i) => {
          const h = hy.find((x) => x.id === e.hypothesis_id) ?? hy[0];
          return <path key={e.id} d={curve(380, h.y, 560, e.y)} className="ph-arc e" pathLength={1} style={{ animationDelay: `${0.4 + i * 0.12}s` }} />;
        })}
        <circle cx="110" cy="300" r="26" className="ph-qnode" />
        <text x="110" y="306" textAnchor="middle" className="ph-qtext">Q</text>
        {hy.map((h) => (
          <g key={h.id} className="ph-hnode">
            <circle cx="380" cy={h.y} r="12" />
            <text x="380" y={h.y - 24} textAnchor="middle" className="ph-hlabel">{h.id}</text>
          </g>
        ))}
        {ex.map((e) => (
          <g key={e.id} className="ph-enode">
            <circle cx="560" cy={e.y} r="7" />
            <text x="578" y={e.y - 4} className="ph-etitle">{e.id} · {e.title}</text>
            <text x="578" y={e.y + 16} className="ph-emeta">{e.measures} · {e.est_gpu_minutes} GPU min</text>
          </g>
        ))}
      </svg>
      <div className="ph-hyps">
        {plan.hypotheses.map((h) => (
          <p key={h.id}><b>{h.id}</b>{h.text}</p>
        ))}
      </div>
      <div className="ph-card ph-ticket">
        <span>Price</span>
        <b>€{(plan.est_credits / 10).toFixed(2)}</b>
        <small>{plan.est_credits} credits · 10 base + 2 per GPU minute · the agent cannot spend more than {Math.round(plan.limits.gpu_budget_seconds / 60)} GPU minutes</small>
      </div>
    </div>
  );
}
