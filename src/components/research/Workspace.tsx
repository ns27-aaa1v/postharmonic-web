import { Link } from "@tanstack/react-router";
import {
  FileTextIcon,
  HouseIcon,
  LayoutGridIcon,
  PlugIcon,
  SettingsIcon,
  StoreIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { Mark } from "@/components/shell/logo";
import type { Project, RunEvent, Shortfall } from "@/lib/research/types";
import { Account, CreditsMeter } from "./Account";
import { Canvas, stageTab, TABS, type Tab } from "./Canvas";
import { Chat } from "./Chat";
import { Connectors } from "./Connectors";
import { Sessions } from "./Sessions";
import "./research.css";

export const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;

const railCls = (active?: boolean) =>
  `flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-xs transition-[transform,scale,background-color,color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 [&_svg]:size-[18px] ${
    active
      ? "bg-brand-tint text-brand-ink"
      : "text-muted-foreground hover:bg-muted hover:text-foreground"
  }`;

function RailItem({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick ?? (active ? undefined : () => toast(`${label} is not in this build yet`))}
      className={railCls(active)}
    >
      {icon}
      {label}
    </button>
  );
}

/** The product's sections down the left edge: research, notes and connectors. */
function Rail({
  demo,
  onSessions,
  onAccount,
}: {
  demo?: boolean;
  onSessions: () => void;
  onAccount: () => void;
}) {
  return (
    <nav
      aria-label="Sections"
      className="row-start-2 hidden w-[84px] flex-col gap-1 border-r border-border px-1.5 py-3 md:flex"
    >
      <RailItem label="Research" icon={<HouseIcon />} active />
      <RailItem label="Notes" icon={<FileTextIcon />} />
      <Connectors
        demo={demo}
        files={[]}
        onFiles={() => toast("Attach files from the question box to use them in a run")}
        trigger={{
          render: <button type="button" className={railCls()} />,
          children: (
            <>
              <PlugIcon />
              Connectors
            </>
          ),
        }}
      />
      <span className="mx-2 my-2 h-px bg-border" aria-hidden="true" />
      <RailItem label="Workspaces" icon={<LayoutGridIcon />} onClick={onSessions} />
      <Link to="/market" className={railCls()}>
        <StoreIcon />
        Market
      </Link>
      <span className="flex-1" />
      <RailItem label="Settings" icon={<SettingsIcon />} onClick={onAccount} />
    </nav>
  );
}

/** How far the run has got, from the GPU time each experiment used against its plan. */
function runProgress(project: Project): number | null {
  const run = project.run;
  if (!run || run.status === "done" || run.status === "failed") return null;
  const planned = Object.fromEntries(
    (project.plan?.experiments ?? []).map((e) => [e.id, e.est_gpu_minutes * 60]),
  );
  const parts = run.experiments.map((e) =>
    e.status === "done" ? 1 : planned[e.id] ? Math.min(0.95, e.gpu_seconds / planned[e.id]) : 0,
  );
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0;
}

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
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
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
  const progress = runProgress(project);
  return (
    <div className="ph-mono dark grid h-full min-h-[600px] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-background text-foreground md:grid-cols-[84px_minmax(320px,400px)_minmax(0,1fr)]">
      <header className="relative col-span-full flex h-12 min-w-0 items-center gap-4 border-b border-border px-4">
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
        {!props.demo && <CreditsMeter onClick={() => setAccountOpen(true)} />}
        {props.demo && (
          <span
            className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
            title="Scripted data: real papers, made-up run numbers"
          >
            Demo
          </span>
        )}
        {progress != null && (
          <div
            className="absolute inset-x-0 -bottom-px h-0.5 bg-transparent"
            role="progressbar"
            aria-label="Run progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div
              className="ph-gleam h-full bg-brand transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${Math.max(2, progress * 100)}%` }}
            />
          </div>
        )}
      </header>
      <Rail
        demo={props.demo}
        onSessions={() => setSessionsOpen(true)}
        onAccount={() => setAccountOpen(true)}
      />
      {!props.demo && (
        <>
          <Sessions open={sessionsOpen} onOpenChange={setSessionsOpen} currentId={project.id} />
          <Account open={accountOpen} onOpenChange={setAccountOpen} projectId={project.id} />
        </>
      )}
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
