import type { Project, WatchHit } from "@/lib/research/types";
import "./WatchView.css";

/* ── watch: the literature after your run ──────────────────────────────── */

const MAX_FOLLOW_UP = 300;

function followUpFor(h: WatchHit): string {
  const q = `Follow up on "${h.title}": ${h.relevance_note}`;
  return q.length > MAX_FOLLOW_UP ? `${q.slice(0, MAX_FOLLOW_UP - 1).trimEnd()}…` : q;
}

function formatDate(iso: string): { label: string; dateTime: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { label: iso, dateTime: iso };
  return {
    label: d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
    dateTime: iso,
  };
}

export function WatchView({ project, onAsk }: { project: Project; onAsk: (q: string) => void }) {
  const w = project.watch;
  if (w.status === "off")
    return (
      <div className="ph-view ph-empty">
        <p>A Keenable Monitor starts watching your topic when the run ends.</p>
      </div>
    );
  const live = w.status === "active";
  return (
    <div className="ph-view ph-watch">
      <div className="ph-pulse" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p className="ph-watch-eyebrow">
        <span className={live ? "ph-watch-dot is-live" : "ph-watch-dot"} aria-hidden="true" />
        Keenable Monitor
      </p>
      <p className="ph-watch-lead">
        {w.status === "checking" ? "Setting up the monitor…" : "Watching your topic"}
      </p>
      <ol>
        {w.hits.map((h) => {
          const date = h.published_at ? formatDate(h.published_at) : null;
          return (
            <li key={h.id} className="ph-card">
              <span className="ph-tag">
                {h.found_by === "monitor" ? "New · monitor" : "Recent · search"}
              </span>
              {date && (
                <time className="ph-watch-date" dateTime={date.dateTime}>
                  {date.label}
                </time>
              )}
              <h3>
                <a href={h.url} target="_blank" rel="noreferrer" className="ph-watch-title">
                  {h.title}
                </a>
              </h3>
              <p>{h.relevance_note}</p>
              <button
                type="button"
                className="ph-watch-follow"
                onClick={() => onAsk(followUpFor(h))}
              >
                Start follow-up →
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
