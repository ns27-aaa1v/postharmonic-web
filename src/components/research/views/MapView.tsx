import { useEffect } from "react";
import type { Project, Source } from "@/lib/research/types";
import "./MapView.css";

const VB_W = 800;
const VB_H = 580;
const CX = 400;
const CY = 290;
/** Placeholder slots shown while the project is still mapping. */
const GHOSTS = 3;

const STOP_WORDS = new Set(["of", "for", "the", "a", "an", "in", "on", "with", "and"]);

/**
 * A short on-canvas name: the part before a colon when it is short, else the first
 * three words with any trailing stop-words dropped. The full title sits in the title attribute.
 */
function shortTitle(title: string): string {
  const t = title.trim();
  const head = t.includes(":") ? (t.split(":")[0] ?? "").trim() : "";
  if (head && head.length <= 22) return head;
  const words = t.split(/\s+/).slice(0, 3);
  while (words.length > 1 && STOP_WORDS.has((words[words.length - 1] ?? "").toLowerCase())) {
    words.pop();
  }
  return words.join(" ");
}

function shortQuestion(q: string): string {
  const words = q.trim().split(/\s+/);
  return words.length > 6 ? `${words.slice(0, 6).join(" ")}…` : q.trim();
}

function nodeRadius(s: Source): number {
  return 10 + (s.relevance ?? 5) * 1.4;
}

/* ── map: the sources as a constellation around the question ───────────── */
export function MapView({
  project,
  selectedId,
  onSelect,
}: {
  project: Project;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const sel: Source | null = project.sources.find((s) => s.id === selectedId) ?? null;
  const setSel = (s: Source) => onSelect(s.id);
  const scanning = project.status === "mapping";
  const count = project.sources.length;
  const ghostIdx = scanning ? Array.from({ length: GHOSTS }, (_, k) => count + k) : [];
  // The ring holds the real sources plus the ghost slots, so ghosts never land on a real node.
  const slots = Math.max(count + ghostIdx.length, 1);
  const pos = (i: number) => {
    const a = (i / slots) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 215 : 175;
    return [CX + Math.cos(a) * r * 1.35, CY + Math.sin(a) * r] as const;
  };
  const failedMapping =
    project.status === "failed" && (count === 0 || /map/i.test(project.failure?.stage ?? ""));
  const quote = sel?.quote.trim() ?? "";
  const quoteChecked = quote !== "" && sel?.quote_verified === true;
  // "Key numbers" only when the text actually holds figures; otherwise it is prose.
  const keyLabel = sel && /\d/.test(sel.key_numbers) ? "Key numbers" : "Takeaway";
  useEffect(() => {
    if (!selectedId && project.sources.length) onSelect(project.sources[0].id);
  }, [project.sources, selectedId, onSelect]);

  return (
    <div className="ph-view ph-map">
      <div className="ph-map-grid">
        <div className="ph-map-main">
          <div className="ph-stage">
            <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="ph-svg">
              <title>Sources mapped around the research question</title>
              <defs>
                <radialGradient id="ph-core">
                  <stop offset="0" stopColor="var(--ph-glow)" />
                  <stop offset="1" stopColor="var(--ph-red)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="ph-sweep" x1="0" x2="1">
                  <stop offset="0" stopColor="var(--ph-glow)" stopOpacity="0" />
                  <stop offset="1" stopColor="var(--ph-glow)" stopOpacity="0.35" />
                </linearGradient>
              </defs>
              {[150, 215, 280].map((r) => (
                <ellipse key={r} cx={CX} cy={CY} rx={r * 1.35} ry={r} className="ph-orbit" />
              ))}
              {scanning && (
                <g className="ph-radar">
                  <path d="M400,290 L690,290 A290,215 0 0,0 605,138 Z" fill="url(#ph-sweep)" />
                </g>
              )}
              {project.sources.map((s, i) => {
                const [x, y] = pos(i);
                return (
                  <line
                    key={`l${s.id}`}
                    x1={CX}
                    y1={CY}
                    x2={x}
                    y2={y}
                    className={`ph-edge ${sel?.id === s.id ? "on" : ""}`}
                    pathLength={1}
                  />
                );
              })}
              <g className="ph-ghosts">
                {ghostIdx.map((i) => {
                  const [x, y] = pos(i);
                  return <circle key={`ghost${i}`} cx={x} cy={y} r={14} className="ph-ghost" />;
                })}
              </g>
              <circle cx={CX} cy={CY} r="70" fill="url(#ph-core)" opacity="0.5" />
              <g className="ph-qgroup">
                <circle cx={CX} cy={CY} r="34" className="ph-qnode" />
                <text x={CX} y={CY + 6} textAnchor="middle" className="ph-qtext">
                  Q
                </text>
                <title>{project.question}</title>
              </g>
              {project.sources.map((s, i) => {
                const [x, y] = pos(i);
                const r = nodeRadius(s);
                return (
                  // biome-ignore lint/a11y/useSemanticElements: an SVG node inside the canvas; a <button> cannot sit in <svg>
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
                    <text x={x} y={y + 4} textAnchor="middle">
                      {s.id}
                    </text>
                    <title>{s.title}</title>
                  </g>
                );
              })}
            </svg>
            {project.sources.map((s, i) => {
              const [x, y] = pos(i);
              return (
                <span
                  key={`t${s.id}`}
                  className={`ph-nlabel ${s.read_depth}${sel?.id === s.id ? " sel" : ""}`}
                  style={{
                    left: `${(x / VB_W) * 100}%`,
                    top: `${((y + nodeRadius(s) + 8) / VB_H) * 100}%`,
                  }}
                  title={s.title}
                  aria-hidden="true"
                >
                  {shortTitle(s.title)}
                </span>
              );
            })}
            <span
              className="ph-qlabel"
              style={{ left: "50%", top: `${((CY + 34 + 10) / VB_H) * 100}%` }}
              title={project.question}
              aria-hidden="true"
            >
              {shortQuestion(project.question)}
            </span>
          </div>
          <div className="ph-legend">
            <span>
              <i className="full" />
              read in full
            </span>
            <span>
              <i className="abstract" />
              abstract only
            </span>
            <span className="ph-count">
              {count} {count === 1 ? "source" : "sources"}
              {scanning ? " so far" : ""}
            </span>
            {scanning && <span className="ph-via">via Keenable Search</span>}
          </div>
        </div>
        <aside className="ph-map-side">
          {failedMapping && (
            <article className="ph-card ph-source ph-failed" role="alert">
              <h2>Mapping stopped</h2>
              {project.failure?.service && (
                <p className="ph-fail-service">{project.failure.service}</p>
              )}
              <p>{project.failure?.message ?? "No sources could be mapped for this question."}</p>
            </article>
          )}
          {sel && (
            <article className="ph-card ph-source" key={sel.id}>
              <header>
                <b>{sel.id}</b>
                <a href={sel.url} target="_blank" rel="noreferrer">
                  {new URL(sel.url).hostname}
                </a>
              </header>
              <h2>{sel.title}</h2>
              <dl>
                <div>
                  <dt>Claim</dt>
                  <dd>{sel.claim}</dd>
                </div>
                <div>
                  <dt>Method</dt>
                  <dd>{sel.method}</dd>
                </div>
                <div>
                  <dt>{keyLabel}</dt>
                  <dd>{sel.key_numbers}</dd>
                </div>
              </dl>
              {quote && <blockquote className="ph-quote">“{quote}”</blockquote>}
              <footer>
                <span className={quoteChecked ? "ok" : ""}>
                  {quoteChecked ? "Quote checked in the text" : "Read from the abstract"}
                </span>
                <span>Relevance {sel.relevance ?? "–"}/10</span>
              </footer>
            </article>
          )}
        </aside>
      </div>
    </div>
  );
}
