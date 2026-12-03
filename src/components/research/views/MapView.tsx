import { useEffect } from "react";
import type { Project, Source } from "@/lib/research/types";

/* ── map: the sources as a constellation around the question ───────────── */
export function MapView({ project, selectedId, onSelect }: { project: Project; selectedId: string | null; onSelect: (id: string) => void }) {
  const sel: Source | null = project.sources.find((s) => s.id === selectedId) ?? null;
  const setSel = (s: Source) => onSelect(s.id);
  const n = 8;
  const pos = (i: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 215 : 175;
    return [400 + Math.cos(a) * r * 1.35, 290 + Math.sin(a) * r];
  };
  const scanning = project.status === "mapping";
  useEffect(() => {
    if (!selectedId && project.sources.length) onSelect(project.sources[0].id);
  }, [project.sources, selectedId, onSelect]);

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
