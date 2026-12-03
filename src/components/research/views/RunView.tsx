import type { Project, RunEvent } from "@/lib/research/types";
import "./RunView.css";

const LANE_WORD: Record<string, string> = {
  pending: "queued",
  running: "running",
  done: "done",
  failed: "failed",
};

/** Time since the run started, as +m:ss (+h:mm:ss from 60 minutes). Never negative. */
function elapsed(ts: string, startedAt: string): string {
  const diff = Date.parse(ts) - Date.parse(startedAt);
  const s = Number.isFinite(diff) ? Math.max(0, Math.floor(diff / 1000)) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `+${h}:${String(m).padStart(2, "0")}:${sec}` : `+${m}:${sec}`;
}

/* ── run: the GPU meter, one lane per experiment, the log ──────────────── */
export function RunView({ project, events }: { project: Project; events: RunEvent[] }) {
  const run = project.run;
  if (!run)
    return (
      <div className="ph-view ph-empty">
        <p>Approve the plan to start the run.</p>
      </div>
    );
  const k = Math.min(1, run.gpu_seconds / run.gpu_budget_seconds);
  const C = 2 * Math.PI * 70;
  const est = Object.fromEntries((project.plan?.experiments ?? []).map((e) => [e.id, e]));
  const jobs = project.findings?.provenance?.jobs ?? [];
  const jobFor = (id: string) => jobs.find((j) => j.experiment_id === id);
  // Largest GPU time across experiments: finished bars show their share of it.
  const maxGpu = Math.max(0, ...run.experiments.map((e) => e.gpu_seconds));
  return (
    <div className="ph-view ph-run">
      <p className="ph-run-cap">
        Claude Code in a <b>Boat</b> VM · jobs on a <b>Verda</b> H100
      </p>
      <div className="ph-meters">
        <div className="ph-gauge">
          <svg viewBox="0 0 180 180" aria-hidden="true">
            <circle cx="90" cy="90" r="70" className="ph-g-track" />
            <circle
              cx="90"
              cy="90"
              r="70"
              className="ph-g-fill"
              strokeDasharray={`${C * k} ${C}`}
            />
          </svg>
          <div>
            <b>{(run.gpu_seconds / 60).toFixed(1)}</b>
            <span>GPU min of {Math.round(run.gpu_budget_seconds / 60)}</span>
          </div>
        </div>
        <div className="ph-stat">
          <span>Credits held</span>
          <b>
            {run.credits_reserved.toLocaleString()}
            <small>credits</small>
          </b>
        </div>
        <div className="ph-stat">
          <span>Charged</span>
          <b className="ph-hot">
            {run.credits_charged == null ? "…" : run.credits_charged.toLocaleString()}
            <small>credits</small>
          </b>
        </div>
        <div className="ph-stat">
          <span>Status</span>
          <b className={`ph-s-${run.status}`}>{run.stalled ? "stalled" : run.status}</b>
        </div>
      </div>
      <ol className="ph-lanes">
        {run.experiments.map((e) => {
          const plan = est[e.id];
          // Running: progress against the planned GPU minutes. Otherwise: share of GPU time.
          const share = maxGpu > 0 ? e.gpu_seconds / maxGpu : 0;
          const p =
            e.status === "running" && plan
              ? Math.min(1, e.gpu_seconds / (plan.est_gpu_minutes * 60))
              : e.status === "pending"
                ? 0
                : share;
          const job = jobFor(e.id);
          const m = e.metrics[0];
          return (
            <li key={e.id} className={`ph-lane ph-s-${e.status}`}>
              <span className="ph-lane-id">{e.id}</span>
              <span className="ph-lane-names">
                <span className="ph-lane-title">{plan?.title ?? e.id}</span>
                {job && (
                  <span className="ph-lane-cmd">
                    <span className="ph-lane-cmd-text" title={job.command}>
                      {job.command}
                    </span>
                    <span className={job.exit_code === 0 ? "ph-lane-exit" : "ph-lane-exit is-fail"}>
                      exit {job.exit_code}
                    </span>
                  </span>
                )}
              </span>
              <span
                className="ph-bar"
                role="img"
                aria-label={`${Math.round(p * 100)}% of GPU time`}
              >
                <i style={{ width: `${p * 100}%` }} />
              </span>
              <span className="ph-lane-gpu">{(e.gpu_seconds / 60).toFixed(1)} GPU min</span>
              <span className="ph-lane-metric">{m ? `${m.name} ${m.value.toFixed(3)}` : "—"}</span>
              <span className="ph-lane-status">
                <i aria-hidden="true" />
                {LANE_WORD[e.status] ?? e.status}
              </span>
            </li>
          );
        })}
      </ol>
      <ol className="ph-term" aria-label="Agent log">
        {events.slice(-9).map((e) => (
          <li key={e.seq} className={`ph-l-${e.type}`}>
            <time dateTime={e.ts}>{elapsed(e.ts, run.started_at)}</time>
            {e.message}
          </li>
        ))}
        {run.status !== "done" && (
          <li className="ph-cursor" aria-hidden="true">
            ▍
          </li>
        )}
      </ol>
    </div>
  );
}
