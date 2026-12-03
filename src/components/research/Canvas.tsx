import { useEffect, useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import type { Project, RunEvent, Source } from "@/lib/research/types";

export const TABS = ["map", "plan", "run", "findings", "watch"] as const;
export type Tab = (typeof TABS)[number];

export function stageTab(p: Project): Tab {
  if (p.watch.hits.length) return "watch";
  if (p.findings) return "findings";
  if (p.run) return "run";
  if (p.plan) return "plan";
  return "map";
}

/* ── map: the sources as a constellation around the question ───────────── */
function MapView({ project }: { project: Project }) {
  const [sel, setSel] = useState<Source | null>(null);
  const n = 8;
  const pos = (i: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 215 : 175;
    return [400 + Math.cos(a) * r * 1.35, 290 + Math.sin(a) * r];
  };
  const scanning = project.status === "mapping";
  useEffect(() => {
    if (!sel && project.sources.length) setSel(project.sources[0]);
  }, [project.sources, sel]);

  return (
    <div className="ph-view ph-map">
      <svg viewBox="0 0 800 580" className="ph-svg">
        <defs>
          <radialGradient id="ph-core"><stop offset="0" stopColor="var(--ph-glow)" /><stop offset="1" stopColor="var(--ph-red)" stopOpacity="0" /></radialGradient>
          <linearGradient id="ph-sweep" x1="0" x2="1"><stop offset="0" stopColor="var(--ph-glow)" stopOpacity="0" /><stop offset="1" stopColor="var(--ph-glow)" stopOpacity="0.35" /></linearGradient>
        </defs>
        {[150, 215, 280].map((r) => (
          <ellipse key={r} cx="400" cy="290" rx={r * 1.35} ry={r} className="ph-orbit" />
        ))}
        {scanning && (
          <g className="ph-radar"><path d="M400,290 L690,290 A290,215 0 0,0 605,138 Z" fill="url(#ph-sweep)" /></g>
        )}
        {project.sources.map((s, i) => {
          const [x, y] = pos(i);
          return <line key={`l${s.id}`} x1="400" y1="290" x2={x} y2={y} className={`ph-edge ${sel?.id === s.id ? "on" : ""}`} pathLength={1} />;
        })}
        <circle cx="400" cy="290" r="70" fill="url(#ph-core)" opacity="0.5" />
        <circle cx="400" cy="290" r="34" className="ph-qnode" />
        <text x="400" y="296" textAnchor="middle" className="ph-qtext">Q</text>
        {project.sources.map((s, i) => {
          const [x, y] = pos(i);
          const r = 10 + (s.relevance ?? 5) * 1.4;
          return (
            <g
              key={s.id}
              className={`ph-node ${s.read_depth} ${sel?.id === s.id ? "sel" : ""}`}
              style={{ transformOrigin: `${x}px ${y}px` }}
              onClick={() => setSel(s)}
              onKeyDown={(e) => e.key === "Enter" && setSel(s)}
              tabIndex={0}
              role="button"
              aria-label={`${s.id}: ${s.title}`}
            >
              <circle cx={x} cy={y} r={r + 10} className="ph-halo" />
              <circle cx={x} cy={y} r={r} />
              <text x={x} y={y + 4} textAnchor="middle">{s.id}</text>
              <text x={x} y={y + r + 18} textAnchor="middle" className="ph-ntitle">
                {s.title.length > 30 ? `${s.title.slice(0, 28)}…` : s.title}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="ph-legend">
        <span><i className="full" />read in full</span>
        <span><i className="abstract" />abstract only</span>
        <span className="ph-count">{project.sources.length} of 8 sources</span>
      </div>
      {sel && (
        <article className="ph-card ph-source" key={sel.id}>
          <header><b>{sel.id}</b><a href={sel.url} target="_blank" rel="noreferrer">{new URL(sel.url).hostname}</a></header>
          <h3>{sel.title}</h3>
          <dl>
            <div><dt>Claim</dt><dd>{sel.claim}</dd></div>
            <div><dt>Method</dt><dd>{sel.method}</dd></div>
            <div><dt>Key numbers</dt><dd>{sel.key_numbers}</dd></div>
          </dl>
          <footer>
            <span className={sel.quote_verified ? "ok" : ""}>{sel.quote_verified ? "Quote checked in the text" : "Read from the abstract"}</span>
            <span>Relevance {sel.relevance ?? "–"}/10</span>
          </footer>
        </article>
      )}
    </div>
  );
}

/* ── plan: question → hypotheses → experiments ─────────────────────────── */
function PlanView({ project }: { project: Project }) {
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

/* ── run: the GPU meter, one lane per experiment, the log ──────────────── */
function RunView({ project, events }: { project: Project; events: RunEvent[] }) {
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

/* ── findings: verdicts, metric against baseline, what ran ─────────────── */
function FindingsView({ project }: { project: Project }) {
  const f = project.findings;
  const plan = project.plan;
  const bars = useMemo(() => (f ? f.experiments.map((e) => ({ id: e.id, title: plan?.experiments.find((x) => x.id === e.id)?.title ?? e.id, m: e.metrics[0] })) : []), [f, plan]);
  if (!f) return <div className="ph-view ph-empty"><p>Findings appear when the run ends.</p></div>;
  const lo = Math.min(...bars.map((b) => Math.min(b.m.value, b.m.baseline ?? b.m.value))) - 0.05;
  const hi = Math.max(...bars.map((b) => b.m.value)) + 0.02;
  const y = (v: number) => 300 - ((v - lo) / (hi - lo)) * 260;
  const base = bars.find((b) => b.m.baseline == null)?.m.value ?? bars[0]?.m.baseline ?? lo;
  return (
    <div className="ph-view ph-findings">
      <div className="ph-verdicts">
        {f.hypotheses.map((h) => (
          <article key={h.id} className={`ph-card ph-v-${h.verdict}`}>
            <header><b>{h.id}</b><span className="ph-vchip">{h.verdict}</span></header>
            <p className="ph-htext">{plan?.hypotheses.find((x) => x.id === h.id)?.text}</p>
            <p>{h.evidence}</p>
          </article>
        ))}
      </div>
      <div className="ph-card ph-chart">
        <header><b>{bars[0]?.m.name}</b><span>against the base model</span></header>
        <svg viewBox="0 0 560 340">
          <line x1="20" x2="540" y1={y(base)} y2={y(base)} className="ph-baseline" />
          <text x="540" y={y(base) - 8} textAnchor="end" className="ph-axis">baseline {base.toFixed(3)}</text>
          {bars.map((b, i) => {
            const x = 50 + i * 125;
            return (
              <g key={b.id} className="ph-bar-g" style={{ animationDelay: `${i * 0.12}s` }}>
                <rect x={x} y={y(b.m.value)} width="70" height={300 - y(b.m.value)} rx="3" className={b.m.baseline == null ? "base" : ""} />
                <text x={x + 35} y={y(b.m.value) - 10} textAnchor="middle" className="ph-val">{b.m.value.toFixed(3)}</text>
                <text x={x + 35} y="324" textAnchor="middle" className="ph-axis">{b.id}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="ph-card ph-report">
        <header><b>Report</b></header>
        <p>{f.report_md}</p>
        <h4>Next</h4>
        <ul>{f.next_directions.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
      {f.provenance && (
        <div className="ph-card ph-jobs">
          <header><b>What ran</b><span>every number traces to a job</span></header>
          <Table>
            <TableBody>
              {f.provenance.jobs.map((j) => (
                <TableRow key={j.job_id}>
                  <TableCell>{j.experiment_id}</TableCell>
                  <TableCell><code>{j.command}</code></TableCell>
                  <TableCell className="text-right tabular-nums">exit {j.exit_code}</TableCell>
                  <TableCell className="text-right tabular-nums">{(j.gpu_seconds / 60).toFixed(1)} min</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

/* ── watch: the literature after your run ──────────────────────────────── */
function WatchView({ project }: { project: Project }) {
  const w = project.watch;
  if (w.status === "off") return <div className="ph-view ph-empty"><p>A Keenable Monitor starts watching your topic when the run ends.</p></div>;
  return (
    <div className="ph-view ph-watch">
      <div className="ph-pulse" aria-hidden="true"><i /><i /><i /></div>
      <p className="ph-watch-lead">{w.status === "checking" ? "Setting up the monitor…" : "Watching your topic"}</p>
      <ol>
        {w.hits.map((h) => (
          <li key={h.id} className="ph-card">
            <span className="ph-tag">{h.found_by === "monitor" ? "New · monitor" : "Recent · search"}</span>
            <h3>{h.title}</h3>
            <p>{h.relevance_note}</p>
            <span className="ph-link">Start follow-up →</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Canvas({ project, events, tab, onTab }: { project: Project; events: RunEvent[]; tab: Tab; onTab: (t: Tab) => void }) {
  const ready: Record<Tab, boolean> = { map: true, plan: !!project.plan, run: !!project.run, findings: !!project.findings, watch: project.watch.status !== "off" };
  return (
    <section className="ph-canvas" aria-label="Visual">
      <nav className="ph-tabs">
        {TABS.map((t, i) => (
          <button key={t} type="button" aria-current={t === tab} disabled={!ready[t]} onClick={() => onTab(t)}>
            <span>{String(i + 1).padStart(2, "0")}</span>{t}
          </button>
        ))}
      </nav>
      <div className="ph-stage" key={tab}>
        {tab === "map" && <MapView project={project} />}
        {tab === "plan" && <PlanView project={project} />}
        {tab === "run" && <RunView project={project} events={events} />}
        {tab === "findings" && <FindingsView project={project} />}
        {tab === "watch" && <WatchView project={project} />}
      </div>
    </section>
  );
}
