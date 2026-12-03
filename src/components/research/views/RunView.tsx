import type { ReactNode } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { Fold } from "@/components/research/Fold";
import { ChartContainer } from "@/components/ui/chart";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { eventLine } from "@/lib/research/events";
import type { Project, RunEvent } from "@/lib/research/types";

const LOSS_RE = /loss\s+([\d.]+)/i;
const ACC_RE = /accuracy\s+([\d.]+)/i;
const EXP_RE = /\b(E\d+)\b/;
const CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };

type Status = "pending" | "running" | "done" | "failed";

interface Bar {
  id: string;
  title: string;
  status: Status;
  start: number;
  end: number;
  value: number | null;
}

/** Seconds as +m:ss, or +h:mm:ss from an hour. Never negative. */
function fmt(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `+${h}:${String(m).padStart(2, "0")}:${ss}` : `+${m}:${ss}`;
}

/** Words of a message, so "E2" matches "E2 started" but not "E20". */
function words(message: string): string[] {
  return message.split(/[^A-Za-z0-9]+/);
}

/** The number a metric message ends with, e.g. "E2 accuracy 0.894". */
function metricOf(e: RunEvent): number | null {
  if (typeof e.value === "number") return e.value;
  const m = e.message.match(/(\d+\.\d+)\s*$/);
  return m ? Number(m[1]) : null;
}

/** A chart card: quiet title on the left, a live mono value on the right. */
function ChartCard({
  title,
  value,
  children,
}: {
  title: string;
  value?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{title}</span>
        {value && <span className="font-mono tabular-nums text-foreground">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Waiting({ text }: { text: string }) {
  return (
    <div className="flex h-[160px] items-center justify-center gap-2 text-xs text-muted-foreground">
      <Spinner className="size-3" />
      {text}
    </div>
  );
}

/* ── run: one timeline of the experiments, then the agent log and jobs ── */
export function RunView({ project, events }: { project: Project; events: RunEvent[] }) {
  const run = project.run;
  if (!run)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Approve the plan to start the run.</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const t0 = Date.parse(run.started_at);
  const at = (ts: string) => {
    const d = (Date.parse(ts) - t0) / 1000;
    return Number.isFinite(d) ? Math.max(0, d) : 0;
  };

  const live = run.status === "starting" || run.status === "running";
  const now = events.length ? at(events[events.length - 1].ts) : 0;
  const plans = Object.fromEntries((project.plan?.experiments ?? []).map((p) => [p.id, p]));
  const jobs = project.findings?.provenance?.jobs ?? [];

  // Place each experiment from its events. Without a start event, it goes
  // after the previous one, sized by its planned GPU minutes.
  const bars: Bar[] = [];
  let cursor = 0;
  for (const e of run.experiments) {
    const status: Status = run.status === "done" && e.status !== "failed" ? "done" : e.status;
    const title = plans[e.id]?.title ?? e.id;
    if (status === "pending") {
      bars.push({ id: e.id, title, status, start: cursor, end: cursor, value: null });
      continue;
    }
    const planned = (plans[e.id]?.est_gpu_minutes ?? 0) * 60;
    const mine = events.filter(
      (ev) => ev.experiment_id === e.id || words(ev.message).includes(e.id),
    );
    const first = mine[0];
    const metric = mine.find((ev) => ev.type === "metric");
    const last = mine[mine.length - 1];
    const start = first ? at(first.ts) : cursor;
    let end: number;
    if (status === "done") end = metric ? at(metric.ts) : start + planned;
    else if (status === "running") end = Math.max(start, now);
    else end = last ? at(last.ts) : start + planned;
    end = Math.max(end, start);
    const value = e.metrics[0]?.value ?? (metric ? metricOf(metric) : null);
    bars.push({ id: e.id, title, status, start, end, value });
    cursor = end;
  }

  const axis = Math.max(1, now, ...bars.map((b) => b.end));
  const pos = (s: number) => `${(s / axis) * 100}%`;

  const gpuFraction =
    run.gpu_budget_seconds > 0 ? Math.min(1, run.gpu_seconds / run.gpu_budget_seconds) : 0;
  const current = bars.find((b) => b.status === "running");
  const doneCount = bars.filter((b) => b.status === "done").length;
  const lastEvent = events.at(-1);
  const failedJobs = jobs.filter((j) => j.exit_code !== 0).length;

  // Live series, built from the events in order. Each loss point is tagged
  // with its experiment; the latest experiment is the one drawn in brand.
  const lossPts: { t: number; loss: number; exp: string }[] = [];
  for (const e of events) {
    const m = LOSS_RE.exec(e.message);
    const loss = m ? Number(m[1]) : Number.NaN;
    if (!Number.isFinite(loss)) continue;
    lossPts.push({
      t: at(e.ts),
      loss,
      exp: e.experiment_id ?? e.message.match(EXP_RE)?.[1] ?? "run",
    });
  }
  const lossExps = [...new Set(lossPts.map((p) => p.exp))];
  const activeExp = lossPts.at(-1)?.exp;
  const lossRows = lossPts.map((p) => ({ t: p.t, [p.exp]: p.loss }));
  const lossNow = lossPts.at(-1)?.loss;

  const accPts = events.flatMap((e) => {
    if (e.type !== "metric") return [];
    const value = typeof e.value === "number" ? e.value : Number(ACC_RE.exec(e.message)?.[1]);
    return Number.isFinite(value) ? [{ t: at(e.ts), value }] : [];
  });
  const accVals = accPts.map((p) => p.value);
  const accRows = accPts.map((p) => ({ t: p.t, acc: p.value }));
  const accNow = accPts.at(-1)?.value;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            {live && <Spinner className="size-3.5" />}
            {current ? (
              <span className="truncate">
                <span className="mr-2 font-mono text-xs font-normal text-muted-foreground">
                  {current.id}
                </span>
                {current.title}
              </span>
            ) : run.status === "failed" ? (
              "The run stopped"
            ) : live ? (
              "Getting the next job ready"
            ) : (
              `All ${bars.length} experiments finished`
            )}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {live ? `${doneCount} of ${bars.length} done · ` : ""}Claude Code in a Boat VM · jobs on
            a Verda H100
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span>
            {(run.gpu_seconds / 60).toFixed(1)} / {(run.gpu_budget_seconds / 60).toFixed(1)} GPU min
          </span>
          <div className="h-1.5 w-[120px] overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${gpuFraction * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="order-1 grid gap-4 lg:grid-cols-2">
        {/* real runs report loss only when the training job logs it: no empty chart after the end */}
        {(live || lossPts.length > 0) && (
          <ChartCard title="Training loss" value={lossNow?.toFixed(3)}>
            {lossPts.length < 1 ? (
              <Waiting text="Waiting for the first loss…" />
            ) : (
              <ChartContainer config={{}} className="aspect-auto h-[160px] w-full">
                <LineChart data={lossRows} margin={CHART_MARGIN}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis
                    type="number"
                    dataKey="t"
                    domain={[0, axis]}
                    tickFormatter={fmt}
                    tickCount={4}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                  />
                  <YAxis
                    domain={[0, "auto"]}
                    tickFormatter={(v: number) => v.toFixed(2)}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  {lossExps.map((exp) => {
                    const c = exp === activeExp ? "var(--brand)" : "var(--ink-3)";
                    return (
                      <Line
                        key={exp}
                        dataKey={exp}
                        stroke={c}
                        strokeWidth={1.5}
                        connectNulls
                        dot={{ r: 2.5, fill: c, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    );
                  })}
                </LineChart>
              </ChartContainer>
            )}
          </ChartCard>
        )}

        <ChartCard title="Accuracy so far" value={accNow != null ? accNow.toFixed(3) : undefined}>
          {accPts.length === 0 ? (
            <Waiting text="Waiting for the first accuracy…" />
          ) : (
            <ChartContainer config={{}} className="aspect-auto h-[160px] w-full">
              <LineChart data={accRows} margin={CHART_MARGIN}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  type="number"
                  dataKey="t"
                  domain={[0, axis]}
                  tickFormatter={fmt}
                  tickCount={4}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                />
                <YAxis
                  domain={[0, 1]}
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                  tickFormatter={(v: number) => (v === 0 || v === 1 ? String(v) : v.toFixed(2))}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <ReferenceLine y={accVals[0]} stroke="var(--ink-3)" strokeDasharray="4 4" />
                <Line
                  dataKey="acc"
                  stroke="var(--ink-2)"
                  strokeWidth={1.5}
                  isAnimationActive={false}
                  dot={(d: { cx?: number; cy?: number; index?: number }) =>
                    d.index === accRows.length - 1 ? (
                      <circle
                        key={`newest-${accRows.length}`}
                        cx={d.cx}
                        cy={d.cy}
                        r={4.5}
                        fill="var(--brand)"
                        className="animate-in fade-in zoom-in-50 duration-300 ease-out fill-mode-both motion-reduce:animate-none"
                      />
                    ) : (
                      <circle
                        key={`point-${d.index}`}
                        cx={d.cx}
                        cy={d.cy}
                        r={2}
                        fill="var(--ink-2)"
                      />
                    )
                  }
                />
              </LineChart>
            </ChartContainer>
          )}
        </ChartCard>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium">Experiments</h2>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-brand" />
              done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-brand/50" />
              running
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-dashed border-border" />
              queued
            </span>
          </div>
        </div>

        <div className="relative flex flex-col divide-y divide-border">
          {bars.map((b, i) => {
            const metricText = b.status === "done" && b.value != null ? b.value.toFixed(3) : null;
            const wide = (b.end - b.start) / axis >= 0.2;
            const flip = b.end / axis > 0.85;
            return (
              <div
                key={b.id}
                style={{ animationDelay: `${Math.min(i * 60, 400)}ms` }}
                className="grid grid-cols-[180px_minmax(0,1fr)] items-center gap-4 py-2 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-both motion-reduce:animate-none"
              >
                <p className="truncate text-sm">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">{b.id}</span>
                  {b.title}
                </p>
                <div className="relative h-7 rounded-md bg-muted/50">
                  {b.status === "pending" ? (
                    <div className="absolute inset-0 rounded-md border border-dashed border-border" />
                  ) : (
                    <div
                      className={
                        b.status === "done"
                          ? "absolute inset-y-0 rounded-md bg-brand transition-[left,width,background-color] duration-500 ease-out motion-reduce:transition-none"
                          : b.status === "running"
                            ? "absolute inset-y-0 rounded-md bg-brand/50 animate-pulse motion-reduce:animate-none transition-[left,width,background-color] duration-500 ease-out motion-reduce:transition-none"
                            : "absolute inset-y-0 rounded-md bg-red transition-[left,width,background-color] duration-500 ease-out motion-reduce:transition-none"
                      }
                      style={{
                        left: pos(b.start),
                        width: `${Math.max(1, ((b.end - b.start) / axis) * 100)}%`,
                      }}
                    >
                      {metricText != null && wide && (
                        <span className="flex h-full items-center justify-end px-2 font-mono text-xs tabular-nums text-[var(--on-brand)] animate-in fade-in zoom-in-95 duration-300 ease-out fill-mode-both motion-reduce:animate-none">
                          {metricText}
                        </span>
                      )}
                    </div>
                  )}
                  {metricText != null && !wide && (
                    <span
                      className={`absolute inset-y-0 flex items-center font-mono text-xs tabular-nums text-muted-foreground animate-in fade-in zoom-in-95 duration-300 ease-out fill-mode-both motion-reduce:animate-none ${flip ? "justify-end pr-1.5 text-right" : "pl-1.5"}`}
                      style={
                        flip ? { right: `${(1 - b.start / axis) * 100}%` } : { left: pos(b.end) }
                      }
                    >
                      {metricText}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {live && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-px bg-brand-ink transition-[left] duration-300 ease-linear motion-reduce:transition-none"
              style={{ left: `calc(196px + (100% - 196px) * ${now / axis})` }}
            />
          )}
        </div>

        <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-4 pt-1">
          <span />
          <div className="relative h-4 text-xs tabular-nums text-muted-foreground">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="absolute top-0 whitespace-nowrap"
                style={{
                  left: `${(i / 3) * 100}%`,
                  transform:
                    i === 0 ? undefined : i === 3 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {fmt((axis * i) / 3)}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="order-2 flex min-w-0 flex-col gap-1 border-t border-border pt-3">
        {events.length > 0 && (
          <Fold
            label={
              live && lastEvent ? (
                <>
                  Agent log
                  <span className="ml-3 font-mono">{eventLine(lastEvent)}</span>
                </>
              ) : (
                "Agent log"
              )
            }
            meta={`${events.length} lines`}
          >
            <div className="my-2 flex max-h-72 flex-col gap-1.5 overflow-y-auto rounded-xl border border-border bg-card p-4">
              {events.map((e) => (
                <div key={e.seq} className="grid grid-cols-[56px_minmax(0,1fr)] gap-3">
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {fmt(at(e.ts))}
                  </span>
                  <span
                    className={`break-words font-mono text-xs ${e.type === "metric" ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    {eventLine(e)}
                  </span>
                </div>
              ))}
            </div>
          </Fold>
        )}

        {jobs.length > 0 && (
          <Fold
            label="Jobs behind the numbers"
            meta={`${jobs.length} ${jobs.length === 1 ? "job" : "jobs"} · ${failedJobs ? `${failedJobs} failed` : "all exit 0"}`}
          >
            <div className="my-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {jobs.map((j) => (
                <div
                  key={j.job_id}
                  className="grid grid-cols-[3.5rem_minmax(0,1fr)_4.5rem_6rem] items-center gap-4 px-4 py-2.5 text-xs transition-[transform,background-color] duration-150 ease-out hover:bg-muted/50 hover:scale-[1.01] motion-reduce:transition-none motion-reduce:hover:scale-100"
                >
                  <span className="font-mono text-muted-foreground">{j.job_id}</span>
                  <span className="truncate font-mono text-foreground">{j.command}</span>
                  <span
                    className={`font-mono tabular-nums ${j.exit_code === 0 ? "text-green" : "text-red"}`}
                  >
                    exit {j.exit_code}
                  </span>
                  <span className="text-right tabular-nums text-muted-foreground">
                    {(j.gpu_seconds / 60).toFixed(1)} GPU min
                  </span>
                </div>
              ))}
            </div>
          </Fold>
        )}
      </div>
    </div>
  );
}
