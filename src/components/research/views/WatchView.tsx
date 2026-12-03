import type { Project } from "@/lib/research/types";

/* ── watch: the literature after your run ──────────────────────────────── */
export function WatchView({ project, onAsk }: { project: Project; onAsk: (q: string) => void }) {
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
