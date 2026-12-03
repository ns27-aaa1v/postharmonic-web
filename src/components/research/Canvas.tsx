import type { Project, RunEvent } from "@/lib/research/types";
import { FindingsView } from "./views/FindingsView";
import { MapView } from "./views/MapView";
import { PlanView } from "./views/PlanView";
import { RunView } from "./views/RunView";
import { WatchView } from "./views/WatchView";

export const TABS = ["map", "plan", "run", "findings", "watch"] as const;
export type Tab = (typeof TABS)[number];

export function stageTab(p: Project): Tab {
  if (p.findings) return "findings";
  if (p.run) return "run";
  if (p.plan) return "plan";
  return "map";
}

export function Canvas({
  project,
  events,
  tab,
  onTab,
  selectedId,
  onSelect,
  onOpenSource,
  onAsk,
}: {
  project: Project;
  events: RunEvent[];
  tab: Tab;
  onTab: (t: Tab) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenSource: (id: string) => void;
  onAsk: (q: string) => void;
}) {
  const ready: Record<Tab, boolean> = { map: true, plan: !!project.plan, run: !!project.run, findings: !!project.findings, watch: project.watch.status !== "off" };
  return (
    <section className="ph-canvas" aria-label="Visual">
      <div className="ph-tabs" role="tablist" aria-label="Stages">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            aria-keyshortcuts={String(i + 1)}
            disabled={!ready[t]}
            onClick={() => onTab(t)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const open = TABS.filter((x) => ready[x]);
              const k = open.indexOf(t) + (e.key === "ArrowRight" ? 1 : -1);
              const next = open[(k + open.length) % open.length];
              onTab(next);
              (e.currentTarget.parentElement?.querySelector(`[data-tab="${next}"]`) as HTMLElement | null)?.focus();
            }}
            data-tab={t}
          >
            <kbd className="ph-key" aria-hidden="true">{i + 1}</kbd>
            {t}
            {t === "watch" && project.watch.hits.length > 0 && <span className="ph-count-badge">{project.watch.hits.length}</span>}
          </button>
        ))}
      </div>
      <div className="ph-stage" key={tab} role="tabpanel">
        {tab === "map" && <MapView project={project} selectedId={selectedId} onSelect={onSelect} />}
        {tab === "plan" && <PlanView project={project} onOpenSource={onOpenSource} />}
        {tab === "run" && <RunView project={project} events={events} />}
        {tab === "findings" && <FindingsView project={project} onOpenSource={onOpenSource} onAsk={onAsk} />}
        {tab === "watch" && <WatchView project={project} onAsk={onAsk} />}
      </div>
    </section>
  );
}
