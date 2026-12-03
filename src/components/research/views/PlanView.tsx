import type { ReactNode } from "react";
import Stack from "@/components/reactbits/Stack";
import type { Project } from "@/lib/research/types";
import "./PlanView.css";

/* Diagram geometry in the SVG's own 900 x 600 units. The HTML labels use the same
   percentages, so they stay on their nodes at any width. */
const W = 900;
const H = 600;
const Q_X = 110;
const H_X = 380;
const E_X = 560;
const at = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

/** Splits text on [S1]-style markers and renders each marker as a chip that opens that source. */
function Cited({ text, onOpen }: { text: string; onOpen: (id: string) => void }) {
  const parts = text.split(/\[(S\d+)\]/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: the split is static and its order never changes
            key={`cite-${i}`}
            type="button"
            className="ph-cite"
            onClick={() => onOpen(part)}
            aria-label={`Open source ${part}`}
          >
            {part}
          </button>
        ) : (
          part
        ),
      )}
    </>
  );
}

/* ── plan: question → hypotheses → experiments ─────────────────────────── */
export function PlanView({
  project,
  onOpenSource,
}: {
  project: Project;
  onOpenSource: (id: string) => void;
}) {
  const plan = project.plan;
  if (!plan)
    return (
      <div className="ph-view ph-empty">
        <p>The plan appears once the map is done.</p>
      </div>
    );
  const hy = plan.hypotheses.map((h, i) => ({
    ...h,
    y: 150 + i * (300 / Math.max(1, plan.hypotheses.length - 1)),
  }));
  const ex = plan.experiments.map((e, i) => ({
    ...e,
    y: 70 + i * (460 / Math.max(1, plan.experiments.length - 1)),
  }));
  const curve = (x1: number, y1: number, x2: number, y2: number) =>
    `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
  const gpuMinutes = Math.floor(plan.limits.gpu_budget_seconds / 60);
  const holdsMore = plan.reserve_credits > plan.est_credits;

  const cards: ReactNode[] = [
    ...hy.map((h) => (
      <article key={`card-${h.id}`} className="ph-flash ph-flash-h">
        <div className="ph-flash-head">
          <span className="ph-flash-kind ph-flash-kind-h">Hypothesis</span>
          <span className="ph-flash-id">{h.id}</span>
        </div>
        <p>
          <Cited text={h.text} onOpen={onOpenSource} />
        </p>
      </article>
    )),
    ...ex.map((e) => (
      <article key={`card-${e.id}`} className="ph-flash ph-flash-e">
        <div className="ph-flash-head">
          <span className="ph-flash-kind ph-flash-kind-e">Experiment</span>
          <span className="ph-flash-id">
            {e.id} · tests {e.hypothesis_id}
          </span>
        </div>
        <h2>{e.title}</h2>
        <p>{e.measures}</p>
        <span className="ph-flash-meta">{e.est_gpu_minutes} GPU min</span>
      </article>
    )),
  ];

  return (
    <div className="ph-view ph-plan">
      <header className="ph-card ph-ticket">
        <div className="ph-price">
          <span>Price</span>
          <b>€{(plan.est_credits / 10).toFixed(2)}</b>
        </div>
        <div className="ph-ticket-note">
          <small>
            {plan.est_credits} credits estimated
            {holdsMore ? ` · up to ${plan.reserve_credits} held while it runs` : ""} · unused
            credits are released
          </small>
          <small>at most {gpuMinutes} GPU minutes</small>
        </div>
      </header>

      <div className="ph-diagram">
        <svg viewBox={`0 0 ${W} ${H}`} className="ph-svg" aria-hidden="true">
          {hy.map((h, i) => (
            <path
              key={h.id}
              d={curve(Q_X, 300, H_X, h.y)}
              className="ph-arc h"
              pathLength={1}
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
          {ex.map((e, i) => {
            const h = hy.find((x) => x.id === e.hypothesis_id) ?? hy[0];
            return (
              <path
                key={e.id}
                d={curve(H_X, h.y, E_X, e.y)}
                className="ph-arc e"
                pathLength={1}
                style={{ animationDelay: `${0.4 + i * 0.12}s` }}
              />
            );
          })}
          <circle cx={Q_X} cy={300} r={26} className="ph-qnode" />
          <text x={Q_X} y={306} textAnchor="middle" className="ph-qtext">
            Q
          </text>
          {hy.map((h) => (
            <circle key={h.id} cx={H_X} cy={h.y} r={12} className="ph-hdot" />
          ))}
          {ex.map((e) => (
            <circle key={e.id} cx={E_X} cy={e.y} r={7} className="ph-edot" />
          ))}
        </svg>

        {hy.map((h) => (
          <div key={h.id} className="ph-hlab" style={at(H_X - 22, h.y)}>
            <span className="ph-hlab-id">{h.id}</span>
            <p>
              <Cited text={h.text} onOpen={onOpenSource} />
            </p>
          </div>
        ))}
        {ex.map((e) => (
          <div key={e.id} className="ph-elab" style={at(E_X + 18, e.y)}>
            <b>
              {e.id} · {e.title}
            </b>
            <span>
              {e.measures} · {e.est_gpu_minutes} GPU min
            </span>
          </div>
        ))}
      </div>

      <section className="ph-flash-deck" aria-label="Plan flash cards">
        <p className="ph-flash-cap">Flash cards · {cards.length} · flick the top card away</p>
        <div className="ph-stack-box">
          <Stack cards={cards} layout="deck" radius={14} />
        </div>
      </section>
    </div>
  );
}
