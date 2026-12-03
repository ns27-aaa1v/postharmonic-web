import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import LatticeLoader from "@/components/reactbits/LatticeLoader";
import type { StatusMarkStatus } from "@/components/reactbits/StatusMark";
import { SourceRef, stripRefs } from "@/components/research/cite";
import { PointMark, planMarks } from "@/components/research/plan-marks";
import { eur } from "@/components/research/Workspace";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Plan, PlannedExperiment, Project } from "@/lib/research/types";
import { cn } from "@/lib/utils";

type Curve = { key: string; d: string; hyp: string | null };

const ENTER =
  "animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none";
const FADE =
  "animate-in fade-in duration-300 ease-out fill-mode-backwards motion-reduce:animate-none";
const enterDelay = (ms: number) => ({ animationDelay: `${Math.min(ms, 400)}ms` });

const refsOf = (text: string) => [...new Set([...text.matchAll(/\[(S\d+)\]/g)].map((m) => m[1]))];

function Refs({ text, onOpen }: { text: string; onOpen: (id: string) => void }) {
  const ids = refsOf(text);
  if (!ids.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {ids.map((id) => (
        <SourceRef key={id} id={id} onOpen={onOpen} />
      ))}
    </div>
  );
}

function HypothesisCard({
  h,
  active,
  onOpen,
  cardRef,
  onActive,
  enterMs,
  status,
}: {
  h: { id: string; text: string };
  status: StatusMarkStatus;
  active: boolean;
  onOpen: (id: string) => void;
  cardRef?: (el: HTMLDivElement | null) => void;
  onActive?: (on: boolean) => void;
  enterMs: number;
}) {
  return (
    <div className={ENTER} style={enterDelay(enterMs)}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: hover/focus only highlights the hypothesis path */}
      <div
        ref={cardRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard focus highlights the path
        tabIndex={0}
        onMouseEnter={() => onActive?.(true)}
        onMouseLeave={() => onActive?.(false)}
        onFocus={() => onActive?.(true)}
        onBlur={() => onActive?.(false)}
        className={cn(
          "rounded-lg border bg-card p-3 outline-none transition-[transform,scale,background-color,border-color,color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
          active ? "border-brand" : "border-border",
        )}
      >
        <p className="flex items-start gap-2 text-sm">
          <PointMark status={status} />
          <span className="rounded bg-brand-tint px-1.5 font-mono text-xs text-brand-ink">
            {h.id}
          </span>
          <span>{stripRefs(h.text)}</span>
        </p>
        <Refs text={h.text} onOpen={onOpen} />
      </div>
    </div>
  );
}

function ExperimentCard({
  e,
  share,
  active,
  cardRef,
  enterMs,
  status,
}: {
  e: PlannedExperiment;
  status: StatusMarkStatus;
  share: number;
  active: boolean;
  cardRef?: (el: HTMLDivElement | null) => void;
  enterMs: number;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return (
    <div className={ENTER} style={enterDelay(enterMs)}>
      <div
        ref={cardRef}
        className={cn(
          "rounded-lg border bg-card px-3 pt-2.5 pb-2.5 transition-[transform,scale,background-color,border-color,color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100",
          active ? "border-brand" : "border-border",
        )}
      >
        <p className="flex items-center gap-2 text-sm font-medium">
          <PointMark status={status} />
          <span className="font-mono text-xs font-normal text-muted-foreground">{e.id}</span>
          {e.title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {e.measures} · <span className="tabular-nums">{e.est_gpu_minutes}</span> GPU min
        </p>
        <div className="mt-2 h-1 rounded-full bg-muted">
          <div
            className="h-1 rounded-full bg-brand transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${(mounted ? share : 0) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function PlanFlow({
  project,
  plan,
  totalGpu,
  onOpenSource,
}: {
  project: Project;
  plan: Plan;
  totalGpu: number;
  onOpenSource: (id: string) => void;
}) {
  const mark = planMarks(project);
  const [hover, setHover] = useState<string | null>(null);
  const [curves, setCurves] = useState<Curve[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const setEl = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) els.current.set(id, el);
      else els.current.delete(id);
    },
    [],
  );

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const measure = () => {
      const r = root.getBoundingClientRect();
      const out: Curve[] = [];
      const link = (key: string, from: string, to: string, hyp: string | null) => {
        const a = els.current.get(from)?.getBoundingClientRect();
        const b = els.current.get(to)?.getBoundingClientRect();
        if (!a || !b || !a.width || !b.width) return;
        const x1 = a.right - r.left;
        const y1 = a.top + a.height / 2 - r.top;
        const x2 = b.left - r.left;
        const y2 = b.top + b.height / 2 - r.top;
        const m = (x1 + x2) / 2;
        out.push({ key, d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`, hyp });
      };
      for (const h of plan.hypotheses) {
        link(`q-${h.id}`, "q", h.id, h.id);
        for (const e of plan.experiments.filter((x) => x.hypothesis_id === h.id))
          link(`${h.id}-${e.id}`, h.id, e.id, h.id);
      }
      setCurves(out);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [plan]);

  const share = (e: PlannedExperiment) => (totalGpu ? e.est_gpu_minutes / totalGpu : 0);
  const dim = (id: string) => hover === id;
  // experiments stagger down the column: 160ms + 60ms per experiment in plan order
  const expEnter = (e: PlannedExperiment) => 160 + plan.experiments.indexOf(e) * 60;

  return (
    <div className="flex flex-col gap-3">
      {/* wide: grid of cards with curves behind */}
      <div
        ref={box}
        className="ph-dots relative hidden rounded-xl border border-border p-6 lg:block"
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
          focusable="false"
        >
          {curves.map((c) => (
            <path
              key={c.key}
              d={c.d}
              fill="none"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              className="transition-colors duration-200 ease-out motion-reduce:transition-none"
              stroke={
                c.hyp && dim(c.hyp) && !c.key.startsWith("q-")
                  ? "var(--brand)"
                  : "var(--line-strong)"
              }
            />
          ))}
        </svg>
        <div className="relative grid grid-cols-[180px_1fr_1fr] gap-x-16 gap-y-5">
          <div
            ref={setEl("q")}
            className={cn(
              "col-start-1 row-span-full self-center rounded-lg border border-border bg-card p-3",
              ENTER,
            )}
            style={{ gridRow: `1 / span ${plan.hypotheses.length}` }}
          >
            <p className="text-xs text-muted-foreground">Question</p>
            <p className="mt-1 line-clamp-4 text-sm">{project.question}</p>
          </div>
          {plan.hypotheses.map((h, i) => {
            const exps = plan.experiments.filter((e) => e.hypothesis_id === h.id);
            return (
              <div key={h.id} className="contents">
                <div className="col-start-2 self-center" style={{ gridRow: i + 1 }}>
                  <HypothesisCard
                    h={h}
                    active={dim(h.id)}
                    onOpen={onOpenSource}
                    status={mark.hyp(h.id)}
                    cardRef={setEl(h.id)}
                    onActive={(on) => setHover(on ? h.id : null)}
                    enterMs={i * 80}
                  />
                </div>
                <div
                  className="col-start-3 flex flex-col gap-2 self-center"
                  style={{ gridRow: i + 1 }}
                >
                  {exps.map((e) => (
                    <ExperimentCard
                      key={e.id}
                      e={e}
                      share={share(e)}
                      active={dim(h.id)}
                      status={mark.exp(e.id)}
                      cardRef={setEl(e.id)}
                      enterMs={expEnter(e)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* narrow: vertical stack with a gutter line */}
      <div className="flex flex-col gap-4 lg:hidden">
        <div className={cn("rounded-lg border border-border bg-card p-3", ENTER)}>
          <p className="text-xs text-muted-foreground">Question</p>
          <p className="mt-1 line-clamp-4 text-sm">{project.question}</p>
        </div>
        {plan.hypotheses.map((h, i) => (
          <div key={h.id} className="flex flex-col gap-2">
            <HypothesisCard
              h={h}
              status={mark.hyp(h.id)}
              active={false}
              onOpen={onOpenSource}
              enterMs={i * 80}
            />
            <div className="relative flex flex-col gap-2 pl-6">
              <div className="absolute top-0 bottom-0 left-2 w-px bg-border" aria-hidden="true" />
              {plan.experiments
                .filter((e) => e.hypothesis_id === h.id)
                .map((e) => (
                  <ExperimentCard
                    key={e.id}
                    e={e}
                    status={mark.exp(e.id)}
                    share={share(e)}
                    active={false}
                    enterMs={expEnter(e)}
                  />
                ))}
            </div>
          </div>
        ))}
      </div>

      <p className={cn("text-xs text-muted-foreground", FADE)}>
        {plan.experiments.length} experiments · <span className="tabular-nums">{totalGpu}</span> GPU
        min planned
      </p>
    </div>
  );
}

export function PlanView({
  project,
  onOpenSource,
  onApprove,
  approving,
  canApprove,
}: {
  project: Project;
  onOpenSource: (id: string) => void;
  onApprove?: () => void;
  approving?: boolean;
  canApprove?: boolean;
}) {
  const plan = project.plan;
  if (!plan)
    return (
      <Empty>
        <EmptyHeader>
          {project.status === "planning" && <LatticeLoader label="Planning experiments" />}
          <EmptyTitle>The plan appears once the map is done.</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const totalGpu = plan.experiments.reduce((s, e) => s + e.est_gpu_minutes, 0);
  const held = plan.reserve_credits > plan.est_credits;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-8">
        <div className={cn("min-w-0", FADE)}>
          <p className="text-2xl font-semibold tabular-nums">{eur(plan.est_credits)}</p>
          <p className="text-xs text-muted-foreground">
            {plan.est_credits} credits estimated
            {held ? ` · up to ${plan.reserve_credits} held` : ""} · at most{" "}
            {Math.floor(plan.limits.gpu_budget_seconds / 60)} GPU min
          </p>
          <p className="mt-2 line-clamp-2 max-w-prose text-sm text-muted-foreground">
            {plan.intent}
          </p>
        </div>
        {canApprove && onApprove && (
          <Button
            size="lg"
            className="shrink-0 transition-[transform,scale] duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
            disabled={approving}
            onClick={onApprove}
          >
            {approving ? "Starting the run…" : `Approve and run · ${eur(plan.est_credits)}`}
          </Button>
        )}
      </div>
      {project.status === "planning" && <LatticeLoader label="Refining the plan" />}
      <PlanFlow project={project} plan={plan} totalGpu={totalGpu} onOpenSource={onOpenSource} />
    </div>
  );
}
