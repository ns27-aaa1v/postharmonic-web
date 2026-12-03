import { useEffect, useMemo, useRef, useState } from "react";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import type { Metric, Project } from "@/lib/research/types";
import "./FindingsView.css";

/* Chart geometry in CSS px. The svg is drawn at the measured width, so 1 unit is 1px and labels keep their size. */
const ML = 44; // room for the y-axis labels
const MR = 92; // gutter to the right of the plot, holds the baseline label
const MT = 40; // headroom above the tallest bar for its value and delta
const MB = 10;

/** Plot height follows the window: 32vh, held between 160px and 320px (same as the CSS clamp). */
const plotHeight = () =>
  typeof window === "undefined"
    ? 260
    : Math.round(Math.min(320, Math.max(160, window.innerHeight * 0.32)));

type Bar = { id: string; title: string; m: Metric };

/** One [S1]-style marker as a small button that opens that source. */
function CiteChip({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      className="ph-cite"
      aria-label={`Open source ${id}`}
      onClick={() => onOpen(id)}
    >
      {id}
    </button>
  );
}

/** Splits text on [S1]-style markers; the odd parts from the split are the source ids. */
function Cited({ text, onOpen }: { text: string; onOpen: (id: string) => void }) {
  return (
    <>
      {text.split(/\[(S\d+)\]/).map((part, i) =>
        // biome-ignore lint/suspicious/noArrayIndexKey: split parts are positional and never reorder
        i % 2 === 1 ? <CiteChip key={i} id={part} onOpen={onOpen} /> : part,
      )}
    </>
  );
}

const fmtTick = (t: number) => (t === 0 ? "0" : t.toFixed(2).replace(/0$/, ""));

function BarChart({ bars, name }: { bars: Bar[]; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(640);
  const [ch, setCh] = useState(plotHeight);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setMeasured(entry.contentRect.width));
    ro.observe(el);
    const onResize = () => setCh(plotHeight());
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const W = Math.max(320, Math.round(measured));
  const x0 = ML;
  const x1 = W - MR;
  const y0 = MT;
  const y1 = ch - MB;
  // The axis always starts at 0 so the gain is drawn at its true size. It tops out at the next quarter above the highest value.
  const top = Math.ceil(Math.max(1, ...bars.map((b) => b.m.value)) * 4) / 4;
  const y = (v: number) => y1 - (v / top) * (y1 - y0);
  const ticks = [0, 1, 2, 3, 4].map((i) => (top * i) / 4);
  const baseRow = bars.find((b) => b.m.baseline == null);
  const baseValue = baseRow?.m.value ?? bars.find((b) => b.m.baseline != null)?.m.baseline ?? null;
  const slot = (x1 - x0) / Math.max(1, bars.length);
  const barW = Math.min(88, slot * 0.56);

  return (
    <div className="ph-chart-plot" ref={ref}>
      <svg
        viewBox={`0 0 ${W} ${ch}`}
        width={W}
        height={ch}
        role="img"
        aria-label={`${name}: ${bars.map((b) => `${b.id} ${b.m.value.toFixed(3)}`).join(", ")}`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x0} x2={x1} y1={y(t)} y2={y(t)} className="ph-grid" />
            <text
              x={x0 - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              className="ph-axis"
            >
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {baseValue != null && (
          <g>
            <line x1={x0} x2={x1} y1={y(baseValue)} y2={y(baseValue)} className="ph-baseline" />
            <text x={x1 + 10} y={y(baseValue) - 24} className="ph-axis">
              baseline
            </text>
            <text x={x1 + 10} y={y(baseValue) - 8} className="ph-axis ph-axis-strong">
              {baseValue.toFixed(3)}
            </text>
          </g>
        )}
        {bars.map((b, i) => {
          const cx = x0 + slot * (i + 0.5);
          const isBase = b.m.baseline == null;
          const ref = b.m.baseline ?? baseValue;
          const delta = isBase || ref == null ? null : b.m.value - ref;
          const by = y(b.m.value);
          return (
            <g key={b.id} className="ph-bar-g" style={{ animationDelay: `${i * 0.12}s` }}>
              <rect
                x={cx - barW / 2}
                y={by}
                width={barW}
                height={y1 - by}
                rx="3"
                className={isBase ? "base" : undefined}
              />
              <text x={cx} y={by - 8} textAnchor="middle" className="ph-val">
                {b.m.value.toFixed(3)}
              </text>
              {/* The delta sits above the value label, on the dark ground, never on the bar fill. */}
              {delta != null && (
                <text
                  x={cx}
                  y={by - 28}
                  textAnchor="middle"
                  className={`ph-delta ${delta >= 0 ? "is-up" : "is-down"}`}
                >
                  {`${delta >= 0 ? "+" : "−"}${Math.abs(delta).toFixed(3)}`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div
        className="ph-chart-x"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, bars.length)}, minmax(0, 1fr))`,
          marginLeft: ML,
          marginRight: MR,
        }}
      >
        {bars.map((b) => (
          <span key={b.id}>
            <b>{b.id}</b>
            {b.title}
          </span>
        ))}
      </div>
    </div>
  );
}

const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;

/** The money flow for one run: held, then charged, then released. Steps appear in sequence unless reduced motion is on. */
function CreditsLedger({ reserved, charged }: { reserved: number; charged: number | null }) {
  const released = charged == null ? null : reserved - charged;
  const [reduce] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [shown, setShown] = useState(reduce ? 3 : 0);
  useEffect(() => {
    if (reduce) return;
    const timers = [1, 2, 3].map((n) => window.setTimeout(() => setShown(n), (n - 1) * 500));
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [reduce]);

  const rows = [
    { key: "held", name: "Held", note: "reserved when the run was approved", value: reserved },
    { key: "charged", name: "Charged", note: "used by the GPU time", value: charged },
    { key: "released", name: "Released", note: "returned to the balance", value: released },
  ];
  return (
    <div className="ph-creem-rows">
      {rows.map((r, i) => (
        <div key={r.key} className={`ph-creem-row is-${r.key}${i < shown ? " is-in" : ""}`}>
          <span className="ph-creem-name">{r.name}</span>
          <span className="ph-creem-note">{r.note}</span>
          <span className="ph-creem-amt">
            {r.value == null ? "—" : eur(r.value)}
            <small>{r.value == null ? "pending" : `${r.value} credits`}</small>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── findings: verdicts, metric against baseline, what ran ─────────────── */
export function FindingsView({
  project,
  onOpenSource,
  onAsk,
}: {
  project: Project;
  onOpenSource: (id: string) => void;
  onAsk: (q: string) => void;
}) {
  const f = project.findings;
  const plan = project.plan;
  const run = project.run;
  const bars = useMemo<Bar[]>(
    () =>
      f
        ? f.experiments
            .filter((e) => e.metrics.length > 0)
            .map((e) => ({
              id: e.id,
              title: plan?.experiments.find((x) => x.id === e.id)?.title ?? e.id,
              m: e.metrics[0],
            }))
        : [],
    [f, plan],
  );
  if (!f)
    return (
      <div className="ph-view ph-empty">
        <p>Findings appear when the run ends.</p>
      </div>
    );
  const metricName = bars[0]?.m.name ?? "Result";
  // The seed-noise note is only drawn when an inconclusive verdict's evidence talks about seeds or noise.
  const seedNote = f.hypotheses.some(
    (h) => h.verdict === "inconclusive" && /seed|noise/i.test(h.evidence),
  );
  return (
    <div className="ph-view ph-findings">
      <div className="ph-verdicts">
        {f.hypotheses.map((h) => (
          <article key={h.id} className={`ph-card ph-v-${h.verdict}`}>
            <header>
              <h2 className="ph-vtitle">{h.id}</h2>
              <span className="ph-vchip">{h.verdict}</span>
            </header>
            <p className="ph-htext">{plan?.hypotheses.find((x) => x.id === h.id)?.text}</p>
            <p>
              <Cited text={h.evidence} onOpen={onOpenSource} />
            </p>
          </article>
        ))}
        {run && (
          <div className="ph-card ph-creem">
            <header>
              <b>CREEM</b>
              <span>credits held, charged, released</span>
            </header>
            <CreditsLedger reserved={run.credits_reserved} charged={run.credits_charged ?? null} />
          </div>
        )}
      </div>
      <div className="ph-card ph-chart">
        <header>
          <b>{metricName}</b>
          <span>against the base model, axis from 0</span>
        </header>
        <BarChart bars={bars} name={metricName} />
        {seedNote && (
          <p className="ph-chart-note">Differences under about 0.01 are within seed noise.</p>
        )}
      </div>
      <div className="ph-card ph-report">
        <header>
          <b>Report</b>
        </header>
        {f.report_md.split(/\n{2,}/).map((para) => (
          <p key={para}>
            <Cited text={para} onOpen={onOpenSource} />
          </p>
        ))}
        <h3 className="ph-subhead">Next</h3>
        <ul className="ph-next">
          {f.next_directions.map((d) => {
            const ask = d.replace(/\s*\[S\d+\]/g, "").trim();
            return (
              <li key={d}>
                <button type="button" className="ph-ask" onClick={() => onAsk(ask)}>
                  {ask}
                </button>
                {Array.from(d.matchAll(/\[(S\d+)\]/g), (m) => (
                  <CiteChip key={`${m[1]}-${m.index}`} id={m[1]} onOpen={onOpenSource} />
                ))}
              </li>
            );
          })}
        </ul>
      </div>
      {f.provenance && (
        <div className="ph-card ph-jobs">
          <header>
            <b>What ran</b>
            <span>every number traces to a job</span>
          </header>
          <Table>
            <TableBody>
              {f.provenance.jobs.map((j) => (
                <TableRow key={j.job_id}>
                  <TableCell>{j.experiment_id}</TableCell>
                  <TableCell>
                    <code>{j.command}</code>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">exit {j.exit_code}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {(j.gpu_seconds / 60).toFixed(1)} min
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
