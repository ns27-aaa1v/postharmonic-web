import { Fragment, useRef } from "react";
import type { Event as ApiEvent, Project as ApiProject } from "@/client";
import type { Project, RunEvent } from "@/lib/research/types";
import { FindingsView } from "./views/FindingsView";
import { GraphSection } from "./views/GraphView";
import { MapView } from "./views/MapView";
import { PlanView } from "./views/PlanView";
import { RunView } from "./views/RunView";
import { WatchView } from "./views/WatchView";

export const TABS = ["map", "plan", "run", "graph", "findings", "watch"] as const;
export type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = {
  map: "Map",
  plan: "Plan",
  run: "Run",
  graph: "Graph",
  findings: "Findings",
  watch: "Watch",
};

export function stageTab(p: Project): Tab {
  if (p.findings) return "findings";
  if (p.run) return "run";
  if (p.plan) return "plan";
  return "map";
}

type StageState = "done" | "live" | "next";

/** How far each stage has got, for the rail's dots and connecting lines. */
function stageStates(p: Project): Record<Tab, StageState> {
  const mapDone = p.status !== "mapping" && p.sources.length > 0;
  return {
    map: mapDone ? "done" : p.status === "mapping" ? "live" : "next",
    plan: p.plan ? "done" : p.status === "planning" ? "live" : "next",
    run: p.run?.status === "done" ? "done" : p.run ? "live" : "next",
    graph: p.run?.status === "done" ? "done" : p.run ? "live" : "next",
    findings: p.findings ? "done" : "next",
    watch: p.watch.status === "active" ? "done" : p.watch.status === "checking" ? "live" : "next",
  };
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
  onApprove,
  approving,
  canApprove,
}: {
  project: Project;
  events: RunEvent[];
  tab: Tab;
  onTab: (t: Tab) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenSource: (id: string) => void;
  onAsk: (q: string) => void;
  onApprove?: () => void;
  approving?: boolean;
  canApprove?: boolean;
}) {
  const states = stageStates(project);
  const open = (t: Tab) => t === "map" || states[t] !== "next";
  const rail = useRef<HTMLDivElement>(null);
  const move = (from: Tab, dir: 1 | -1) => {
    const avail = TABS.filter(open);
    const next = avail[(avail.indexOf(from) + dir + avail.length) % avail.length];
    onTab(next);
    rail.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };

  return (
    <section className="ph-drift flex min-h-0 min-w-0 flex-col" aria-label="Live view">
      <div
        ref={rail}
        role="tablist"
        aria-label="Stages"
        className="flex h-12 shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-4"
      >
        {TABS.map((t, i) => {
          const s = states[t];
          const selected = t === tab;
          return (
            <Fragment key={t}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-px w-6 shrink-0 ${states[TABS[i - 1]] === "done" && s !== "next" ? "bg-brand" : "bg-border"}`}
                />
              )}
              <button
                type="button"
                role="tab"
                data-tab={t}
                aria-selected={selected}
                aria-keyshortcuts={String(i + 1)}
                title={`${LABEL[t]} (${i + 1})`}
                disabled={!open(t)}
                tabIndex={selected ? 0 : -1}
                onClick={() => onTab(t)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") move(t, 1);
                  if (e.key === "ArrowLeft") move(t, -1);
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-[transform,scale,background-color,color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] disabled:hover:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 disabled:cursor-default disabled:opacity-40 ${
                  selected
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${
                    s === "done"
                      ? "bg-brand"
                      : s === "live"
                        ? "animate-pulse bg-brand ring-4 ring-brand/20 motion-reduce:animate-none"
                        : "border border-muted-foreground/60"
                  }`}
                />
                {LABEL[t]}
                {t === "watch" && project.watch.hits.length > 0 && (
                  <span className="rounded-full bg-brand-tint px-1.5 font-mono text-xs text-brand-ink tabular-nums">
                    {project.watch.hits.length}
                  </span>
                )}
              </button>
            </Fragment>
          );
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" role="tabpanel" aria-label={LABEL[tab]}>
        <div
          className="mx-auto w-full max-w-6xl p-6 xl:p-8 duration-200 animate-in fade-in motion-reduce:animate-none"
          key={tab}
        >
          {tab === "map" && (
            <MapView project={project} selectedId={selectedId} onSelect={onSelect} />
          )}
          {tab === "plan" && (
            <PlanView
              project={project}
              onOpenSource={onOpenSource}
              onApprove={onApprove}
              approving={approving}
              canApprove={canApprove}
            />
          )}
          {tab === "run" && <RunView project={project} events={events} />}
          {tab === "graph" && (
            // The workspace's hand-written types mirror the API's JSON; the graph view takes the
            // generated ones.
            <GraphSection
              project={project as unknown as ApiProject}
              events={events as unknown as ApiEvent[]}
            />
          )}
          {tab === "findings" && (
            <FindingsView project={project} onOpenSource={onOpenSource} onAsk={onAsk} />
          )}
          {tab === "watch" && <WatchView project={project} onAsk={onAsk} />}
        </div>
      </div>
    </section>
  );
}
