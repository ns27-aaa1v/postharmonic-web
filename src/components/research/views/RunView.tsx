import type { Project, RunEvent } from "@/lib/research/types";

/* ── run: the GPU meter, one lane per experiment, the log ──────────────── */
export function RunView({ project, events }: { project: Project; events: RunEvent[] }) {
  const run = project.run;
  if (!run) return <div className="ph-view ph-empty"><p>Approve the plan to start the run.</p></div>;
  const k = Math.min(1, run.gpu_seconds / run.gpu_budget_seconds);
  const C = 2 * Math.PI * 70;
  const est = Object.fromEntries((project.plan?.experiments ?? []).map((e) => [e.id, e]));
  return (
    <div className="ph-view ph-run">
      <div className="ph-meters">
        <div className="ph-gauge">
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="70" className="ph-g-track" />
            <circle cx="90" cy="90" r="70" className="ph-g-fill" strokeDasharray={`${C * k} ${C}`} />
          </svg>
          <div><b>{(run.gpu_seconds / 60).toFixed(1)}</b><span>of {Math.round(run.gpu_budget_seconds / 60)} GPU min</span></div>
        </div>
        <div className="ph-stat"><span>Credits held</span><b>{run.credits_reserved}</b></div>
        <div className="ph-stat"><span>Charged</span><b className="ph-hot">{run.credits_charged ?? "…"}</b></div>
        <div className="ph-stat"><span>Status</span><b className={`ph-s-${run.status}`}>{run.stalled ? "stalled" : run.status}</b></div>
      </div>
      <ol className="ph-lanes">
        {run.experiments.map((e) => {
          const plan = est[e.id];
          const p = plan ? Math.min(1, e.gpu_seconds / (plan.est_gpu_minutes * 60)) : e.status === "done" ? 1 : 0;
          const m = e.metrics[0];
          return (
            <li key={e.id} className={`ph-lane ph-s-${e.status}`}>
              <span className="ph-lane-id">{e.id}</span>
              <span className="ph-lane-title">{plan?.title ?? e.id}</span>
              <span className="ph-bar"><i style={{ width: `${(e.status === "done" ? 1 : p) * 100}%` }} /></span>
              <span className="ph-lane-gpu">{(e.gpu_seconds / 60).toFixed(1)} min</span>
              <span className="ph-lane-metric">{m ? `${m.name} ${m.value.toFixed(3)}` : e.status}</span>
            </li>
          );
        })}
      </ol>
      <ol className="ph-term" aria-label="Agent log">
        {events.slice(-9).map((e) => (
          <li key={e.seq} className={`ph-l-${e.type}`}>
            <time>{new Date(e.ts).toLocaleTimeString([], { minute: "2-digit", second: "2-digit" })}</time>
            {e.message}
          </li>
        ))}
        {run.status !== "done" && <li className="ph-cursor">▍</li>}
      </ol>
    </div>
  );
}
