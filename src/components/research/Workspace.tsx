import { useEffect, useState } from "react";
import { Mark } from "@/components/shell/logo";
import type { Project, RunEvent, Shortfall } from "@/lib/research/types";
import { Canvas, stageTab, TABS, type Tab } from "./Canvas";
import { Chat } from "./Chat";
import "./research.css";

export const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;

/** The research screen: the conversation on the left, the live view on the right. */
export function Workspace(props: {
  project: Project;
  events: RunEvent[];
  demo?: boolean;
  onApprove: () => void;
  approving: boolean;
  shortfall: Shortfall | null;
  onCheckout: () => void;
  onAsk: (q: string) => void;
}) {
  const { project } = props;
  const auto = stageTab(project);
  const [tab, setTab] = useState<Tab>(auto);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // follow the project into every new stage, even after the reader picked a tab
  useEffect(() => setTab(auto), [auto]);
  const pick = (t: string) => setTab(t as Tab);
  const openSource = (id: string) => {
    setSelectedId(id);
    setTab("map");
  };

  // 1–5 jump between canvas stages (not while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]"))
        return;
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) setTab(TABS[n - 1]);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const run = project.run;
  return (
    <div className="ph-mono dark grid h-full min-h-[600px] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]">
      <header className="col-span-full flex h-12 min-w-0 items-center gap-4 border-b border-border px-4">
        <span className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight">
          <Mark className="size-4 text-brand-ink" />
          postharmonic
        </span>
        <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
        <h1
          className="min-w-0 flex-1 truncate text-sm text-muted-foreground"
          title={project.question}
        >
          {project.question}
        </h1>
        {run && (
          <p
            className="hidden shrink-0 items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums lg:flex"
            title="Held when you approve. Charged for what the run used. The rest is released."
          >
            {run.credits_charged == null ? (
              <>
                <span className="size-1.5 animate-pulse rounded-full bg-orange motion-reduce:animate-none" />
                {run.credits_reserved} credits held
              </>
            ) : (
              <>
                <span className="size-1.5 rounded-full bg-green" />
                {eur(run.credits_charged)} charged · {run.credits_reserved - run.credits_charged}{" "}
                credits released
              </>
            )}
          </p>
        )}
        {props.demo && (
          <span
            className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
            title="Scripted data: real papers, made-up run numbers"
          >
            Demo
          </span>
        )}
      </header>
      <Chat {...props} onShow={pick} onOpenSource={openSource} />
      <Canvas
        project={project}
        events={props.events}
        tab={tab}
        onTab={pick}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onOpenSource={openSource}
        onAsk={props.onAsk}
        onApprove={props.onApprove}
        approving={props.approving}
        canApprove={project.status === "planned" && !props.shortfall}
      />
    </div>
  );
}
