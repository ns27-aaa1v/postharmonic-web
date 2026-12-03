import { useMemo } from "react";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import type { Project } from "@/lib/research/types";

/* ── findings: verdicts, metric against baseline, what ran ─────────────── */
export function FindingsView({ project, onOpenSource, onAsk }: { project: Project; onOpenSource: (id: string) => void; onAsk: (q: string) => void }) {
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
