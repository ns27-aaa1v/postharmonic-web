import { ArrowRightIcon, CheckIcon, CircleDashedIcon, XIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { Cited, stripRefs } from "@/components/research/cite";
import { ListModelButton } from "@/components/research/market/ListModel";
import { Report } from "@/components/research/Report";
import { eur } from "@/components/research/Workspace";
import { Button } from "@/components/ui/button";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import type { Project, Verdict } from "@/lib/research/types";
import { cn } from "@/lib/utils";

const VERDICT: Record<Verdict, { label: string; cls: string; Icon: typeof CheckIcon }> = {
  supported: { label: "Supported", cls: "bg-green-tint text-green", Icon: CheckIcon },
  inconclusive: {
    label: "Inconclusive",
    cls: "bg-orange-tint text-orange",
    Icon: CircleDashedIcon,
  },
  refuted: { label: "Refuted", cls: "bg-red-tint text-red", Icon: XIcon },
};

const config = { value: { label: "Value", color: "var(--chart-1)" } } satisfies ChartConfig;

const signed = (n: number) => `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(3)}`;

const FADE =
  "animate-in fade-in duration-300 ease-out fill-mode-backwards motion-reduce:animate-none";
const ENTER =
  "animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none";
const enterDelay = (ms: number) => ({ animationDelay: `${Math.min(ms, 400)}ms` });
const PRESS =
  "transition-[transform,scale,background-color,border-color,color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100";

type Row = { id: string; title: string; value: number; delta: number | null };

function Tick({
  x,
  y,
  payload,
  bars,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
  bars: Row[];
}) {
  const b = bars.find((r) => r.id === payload?.value);
  return (
    <g transform={`translate(${x},${y})`} fontSize={12}>
      <text y={16} textAnchor="middle" fill="var(--ink-2)" fontFamily="var(--font-mono, monospace)">
        {payload?.value}
      </text>
      {b?.delta != null && (
        <text y={32} textAnchor="middle" fill="var(--green)" className="tabular-nums">
          {signed(b.delta)}
        </text>
      )}
    </g>
  );
}

/* credits split: the bar grows from 0 to its value once it mounts */
function CreditsSplit({ pct }: { pct: number }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full bg-brand transition-[width] duration-700 ease-out motion-reduce:transition-none"
        style={{ width: `${mounted ? pct : 0}%` }}
      />
    </div>
  );
}

function ReportToggle({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border bg-card p-4">
      <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide full report" : "Show full report"}
      </Button>
      {open && <div className={cn("mt-2", FADE)}>{children}</div>}
    </div>
  );
}

function MetricsList({ f, plan }: { f: NonNullable<Project["findings"]>; plan: Project["plan"] }) {
  const [all, setAll] = useState(false);
  const rows = f.experiments.flatMap((e) =>
    e.metrics.map((m) => ({ e, m, title: plan?.experiments.find((x) => x.id === e.id)?.title })),
  );
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, 4);
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <span className="text-xs text-muted-foreground">Metrics against baseline</span>
      {shown.map(({ e, m, title }) => {
        const d = m.baseline == null ? null : m.value - m.baseline;
        return (
          <div key={`${e.id}-${m.name}`} className="flex items-baseline gap-3 text-sm tabular-nums">
            <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
            <span className="min-w-0 flex-1 truncate" title={title}>
              {m.name}
            </span>
            <span className="font-medium">{Number(m.value.toFixed(3))}</span>
            {d != null && (
              <span className={cn("text-xs", d >= 0 ? "text-green" : "text-red")}>
                {signed(d)} vs {Number((m.baseline ?? 0).toFixed(3))}
              </span>
            )}
          </div>
        );
      })}
      {rows.length > 4 && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${rows.length} metrics`}
        </Button>
      )}
    </div>
  );
}

/* ── findings: verdicts, accuracy chart, credits split, report ── */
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

  const bars: Row[] = useMemo(
    () =>
      f
        ? f.experiments
            .filter((e) => e.metrics.length > 0)
            .map((e) => {
              const m = e.metrics[0];
              return {
                id: e.id,
                title: plan?.experiments.find((x) => x.id === e.id)?.title ?? e.id,
                value: m.value,
                delta: m.baseline == null ? null : m.value - m.baseline,
              };
            })
        : [],
    [f, plan],
  );

  if (!f)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyDescription>Findings appear when the run ends.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );

  const base = bars.find((b) => b.delta == null);
  // the headline is the first treatment against the baseline, not the largest number:
  // later arms are often refinements whose extra gain sits inside seed noise
  const best = bars.find((b) => b.delta != null) ?? null;
  const held = run?.credits_reserved ?? 0;
  const charged = run?.credits_charged ?? null;
  const released = charged == null ? null : held - charged;
  const pct = held > 0 && charged != null ? Math.min(100, (charged / held) * 100) : 0;
  // Accuracy-style metrics sit in 0..1; anything else (seconds, counts) needs its own scale.
  const unit = bars.every((b) => b.value >= 0 && b.value <= 1);
  const names = new Set(f.experiments.flatMap((e) => e.metrics.slice(0, 1).map((m) => m.name)));
  const metricName = names.size === 1 ? [...names][0] : "Headline metric per experiment";
  const sims = (f.media ?? []).filter((m) => /\.(mp4|webm)$/i.test(m.name));

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-3 sm:grid-cols-2">
        {f.hypotheses.map((h, i) => {
          const v = VERDICT[h.verdict];
          const text = plan?.hypotheses.find((x) => x.id === h.id)?.text;
          return (
            <div key={h.id} className={cn("flex", ENTER)} style={enterDelay(i * 60)}>
              <div
                className={cn(
                  "flex flex-1 flex-col gap-2 rounded-xl border border-border bg-card p-4",
                  PRESS,
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${v.cls}`}
                  >
                    <v.Icon className="size-3" />
                    {v.label}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{h.id}</span>
                </div>
                {text && <p className="text-sm font-medium">{text}</p>}
                <p className="text-sm text-muted-foreground">
                  <Cited text={h.evidence} onOpen={onOpenSource} />
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {sims.length > 0 && (
        <div className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4", FADE)}>
          <h2 className="text-sm text-muted-foreground">Simulations the agent rendered</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {sims.map((m) => (
              <figure key={m.sha256 || m.url} className="flex flex-col gap-1">
                <video
                  controls
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  src={m.url}
                  className="aspect-video w-full rounded-md border border-border bg-muted object-contain"
                />
                <figcaption className="text-xs text-muted-foreground">
                  <span className="font-mono">{m.experiment_id}</span>{" "}
                  {plan?.experiments.find((x) => x.id === m.experiment_id)?.title ?? ""} ·{" "}
                  <span className="font-mono">{m.name}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {bars.length > 0 && (
        <div className={cn("rounded-xl border bg-card p-4", FADE)}>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-muted-foreground">{metricName}</h2>
              {base && best && best.delta != null && (
                <>
                  <p
                    className={cn(
                      "mt-1 flex items-baseline gap-2 text-3xl font-semibold tracking-tight tabular-nums",
                      FADE,
                    )}
                  >
                    <span className="text-muted-foreground">{base.value.toFixed(3)}</span>
                    <ArrowRightIcon
                      className="size-5 self-center text-muted-foreground"
                      aria-label="to"
                    />
                    {best.value.toFixed(3)}
                    <span
                      className="rounded-full bg-green-tint px-2 py-0.5 text-sm font-medium text-green animate-in fade-in zoom-in-95 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none"
                      style={enterDelay(200)}
                    >
                      {signed(best.delta)}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {best.title} ({best.id}) against {base.title.toLowerCase()} ({base.id})
                  </p>
                </>
              )}
            </div>
            <span className="text-xs text-muted-foreground">Scale starts at 0</span>
          </div>
          <ChartContainer config={config} className="h-[260px] w-full">
            <BarChart data={bars} margin={{ top: 20, right: 16, bottom: 16, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="id"
                axisLine={false}
                tickLine={false}
                interval={0}
                height={44}
                tick={<Tick bars={bars} />}
              />
              <YAxis
                domain={unit ? [0, 1] : [0, "auto"]}
                ticks={unit ? [0, 0.25, 0.5, 0.75, 1] : undefined}
                axisLine={false}
                tickLine={false}
                width={36}
                tick={{ fontSize: 12, fill: "var(--ink-2)" }}
              />
              <ChartTooltip
                cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                content={
                  <ChartTooltipContent
                    hideIndicator
                    labelFormatter={(_, p) => {
                      const r = p?.[0]?.payload as Row | undefined;
                      return r ? `${r.id} · ${r.title}` : "";
                    }}
                    formatter={(v, _n, item) => {
                      const d = (item.payload as Row).delta;
                      return (
                        <span className="flex w-full items-center justify-between gap-4 tabular-nums">
                          <span className="text-muted-foreground">Value</span>
                          <span className="font-medium">
                            {Number(v).toFixed(3)}
                            {d != null && <span className="ml-2 text-green">{signed(d)}</span>}
                          </span>
                        </span>
                      );
                    }}
                  />
                }
              />
              {base && (
                <ReferenceLine
                  y={base.value}
                  stroke="var(--ink-3)"
                  strokeDasharray="4 4"
                  label={{
                    value: `base ${base.value.toFixed(3)}`,
                    position: "insideTopRight",
                    fontSize: 12,
                    fill: "var(--ink-2)",
                  }}
                />
              )}
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                {bars.map((b) => (
                  <Cell key={b.id} fill={b.delta == null ? "var(--chart-3)" : "var(--chart-1)"} />
                ))}
                <LabelList
                  dataKey="value"
                  position="top"
                  offset={6}
                  fontSize={12}
                  fill="var(--ink)"
                  formatter={(v: unknown) => Number(v).toFixed(3)}
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
      )}

      <MetricsList f={f} plan={plan} />

      {run && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <span className="text-xs text-muted-foreground">Credits · CREEM</span>
          <CreditsSplit pct={pct} />
          {charged == null ? (
            <span className="text-xs text-muted-foreground">Charging when the run ends</span>
          ) : (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums text-muted-foreground">
              <span>
                Held {held} · {eur(held)}
              </span>
              <span className="font-medium text-foreground">
                Charged {charged} · {eur(charged)}
              </span>
              <span>
                Released {released} · {eur(released ?? 0)}
              </span>
            </div>
          )}
        </div>
      )}

      <ListModelButton project={project} />

      <div className="flex flex-col gap-4">
        <ReportToggle>
          <Report findings={f} onOpenSource={onOpenSource} />
        </ReportToggle>
        {f.next_directions.length > 0 && (
          <div className="flex flex-col items-start gap-2">
            <span className="text-xs text-muted-foreground">Next</span>
            {f.next_directions.slice(0, 3).map((d) => (
              <Button
                key={d}
                variant="outline"
                size="sm"
                className={cn(
                  "group h-auto justify-start gap-2 py-1.5 text-left whitespace-normal",
                  PRESS,
                )}
                onClick={() => onAsk(stripRefs(d))}
              >
                <ArrowRightIcon className="size-3.5 shrink-0 transition-[transform,scale] duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
                {stripRefs(d)}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
