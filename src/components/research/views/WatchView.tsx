import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon, SparklesIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/research/api";
import type { Project, WatchHit } from "@/lib/research/types";

function dateLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/* stable 0–359 angle from a hit id, so a blip never moves between renders */
function angleFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 360;
}

/* 0 = newest (closest to centre), 1 = oldest. Falls back to list order. */
function recencyFractions(hits: WatchHit[]): number[] {
  const times = hits.map((h) => (h.published_at ? Date.parse(h.published_at) : Number.NaN));
  if (times.every((t) => !Number.isNaN(t)) && new Set(times).size > 1) {
    const max = Math.max(...times);
    const min = Math.min(...times);
    return times.map((t) => (max - t) / (max - min));
  }
  const n = hits.length;
  return hits.map((_, i) => (n <= 1 ? 0 : i / (n - 1)));
}

function shortLabel(title: string): string {
  const words = title.trim().split(/\s+/);
  return words.length > 3 ? `${words.slice(0, 3).join(" ")}…` : words.join(" ");
}

/* ── radar: each hit is a blip on a sweep ──────────────────────────────── */
function Radar({ hits, onPick }: { hits: WatchHit[]; onPick: (id: string) => void }) {
  const fractions = recencyFractions(hits);

  return (
    <div className="@container relative mx-auto aspect-square w-full max-w-[min(480px,calc(100dvh-15rem))] rounded-full border border-border bg-card">
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 size-full"
        role="img"
        aria-label="Radar of new papers"
      >
        {[30, 60, 90].map((r) => (
          <circle
            key={r}
            cx={100}
            cy={100}
            r={r}
            fill="none"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "var(--line)" }}
          />
        ))}
        <line
          x1={100}
          y1={10}
          x2={100}
          y2={190}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          style={{ stroke: "var(--line)" }}
        />
        <line
          x1={10}
          y1={100}
          x2={190}
          y2={100}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          style={{ stroke: "var(--line)" }}
        />
        <g
          className="animate-spin motion-reduce:animate-none"
          style={{ transformOrigin: "100px 100px", animationDuration: "6s" }}
        >
          <path
            d="M100 100 L30.1 42.1 A90 90 0 0 1 100 10 Z"
            style={{ fill: "var(--brand)", fillOpacity: 0.08 }}
          />
          <line
            x1={100}
            y1={100}
            x2={100}
            y2={10}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "var(--brand)" }}
          />
        </g>
      </svg>

      <span className="pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground" />
      <span className="pointer-events-none absolute left-1/2 top-1/2 mt-3 -translate-x-1/2 text-xs text-muted-foreground">
        your run
      </span>

      {hits.map((h, i) => {
        const monitor = h.found_by === "monitor";
        const r = 20 + 14 * fractions[i];
        const theta = ((angleFor(h.id) - 90) * Math.PI) / 180;
        const x = 50 + r * Math.cos(theta);
        const y = 50 + r * Math.sin(theta);
        const onRight = x > 50;
        const delay = `${Math.min(i * 80, 480)}ms`;
        return (
          <div
            key={h.id}
            className="absolute size-0 animate-in fade-in zoom-in-50 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: delay }}
          >
            <span
              aria-hidden
              className="absolute -left-[5px] -top-[5px] size-2.5 rounded-full bg-brand opacity-0 animate-ping motion-reduce:animate-none"
              style={{
                animationDuration: "1.2s",
                animationIterationCount: 2,
                animationDelay: `calc(${delay} + 300ms)`,
              }}
            />
            <button
              type="button"
              aria-label={h.title}
              onClick={() => onPick(h.id)}
              className={`absolute -left-[5px] -top-[5px] size-2.5 rounded-full transition-transform duration-150 ease-out hover:scale-110 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 ${
                monitor ? "bg-brand" : "border border-brand bg-card"
              }`}
            />
            <span
              style={{ maxWidth: `calc(${onRight ? 100 - x : x}cqw - 20px)` }}
              className={`pointer-events-none absolute top-[-8px] truncate text-xs text-muted-foreground ${
                onRight ? "left-3" : "right-3"
              }`}
            >
              {shortLabel(h.title)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ── watch: the literature found after your run ────────────────────────── */
export function WatchView({ project }: { project: Project; onAsk?: (q: string) => void }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const check = useMutation({
    mutationFn: () => api.checkWatch(project.id),
    onSettled: () => qc.invalidateQueries({ queryKey: ["project", project.id] }),
  });
  const follow = useMutation({
    mutationFn: (hitId: string) => api.followUp(hitId),
    onSuccess: (p) => navigate({ to: "/p/$id", params: { id: p.id } }),
  });
  const [flash, setFlash] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1200);
    return () => clearTimeout(t);
  }, [flash]);

  const w = project.watch;
  if (w.status === "off")
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>A Keenable Monitor starts watching your topic when the run ends.</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const count = w.hits.length;

  const pick = (id: string) => {
    cardRefs.current[id]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    setFlash(id);
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-300 ease-out fill-mode-both motion-reduce:animate-none">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-medium">Keenable Monitor</h2>
          {w.status === "checking" || check.isPending ? (
            <Spinner className="size-3" />
          ) : (
            <span aria-hidden className="size-2 rounded-full bg-green" />
          )}
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs tabular-nums text-muted-foreground">
            {count} new {count === 1 ? "paper" : "papers"} since your run
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={w.status === "checking" || check.isPending}
            onClick={() => check.mutate()}
          >
            {check.isPending ? "Checking…" : "Check now"}
          </Button>
        </div>
      </header>
      {check.isError && <p className="text-xs text-destructive">The check failed. Try again.</p>}
      {follow.isError && (
        <p className="text-xs text-destructive">Could not start the follow-up. Try again.</p>
      )}

      {count === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No new papers yet.</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <Radar hits={w.hits} onPick={pick} />

          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-3">
              {w.hits.map((h, i) => {
                const monitor = h.found_by === "monitor";
                const Icon = monitor ? SparklesIcon : SearchIcon;
                const date = dateLabel(h.published_at);
                return (
                  <li
                    key={h.id}
                    ref={(el) => {
                      cardRefs.current[h.id] = el;
                    }}
                    style={{ animationDelay: `${Math.min(i * 60, 400)}ms` }}
                    className={`group flex gap-4 rounded-xl border border-border bg-card p-4 animate-in fade-in slide-in-from-bottom-2 animation-duration-300 ease-out fill-mode-both transition-[transform,background-color,border-color] duration-150 hover:scale-[1.02] motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:scale-100 ${
                      flash === h.id ? "ring-1 ring-brand/50" : ""
                    }`}
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink transition-transform duration-150 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                      <Icon className="size-4" aria-hidden />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium hover:underline"
                      >
                        {h.title}
                      </a>
                      <p className="text-sm text-muted-foreground">{h.relevance_note}</p>
                      <p className="text-xs text-muted-foreground">
                        {monitor
                          ? "New paper · found by the monitor"
                          : "Recent paper · found by search"}
                        {date ? ` · ${date}` : ""}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0 self-start transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
                      disabled={follow.isPending}
                      onClick={() => follow.mutate(h.id)}
                    >
                      {follow.isPending && follow.variables === h.id
                        ? "Starting…"
                        : "Start follow-up"}
                    </Button>
                  </li>
                );
              })}
            </ul>
            <section className="rounded-xl border border-border bg-card p-4 animate-in fade-in slide-in-from-bottom-2 animation-duration-300 fill-mode-backwards motion-reduce:animate-none">
              <h3 className="text-xs text-muted-foreground">What the monitor watches</h3>
              <p className="mt-1.5 text-sm text-balance">{project.question}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Found by the monitor</dt>
                  <dd className="font-mono text-lg tabular-nums">
                    {w.hits.filter((h) => h.found_by === "monitor").length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Found by search</dt>
                  <dd className="font-mono text-lg tabular-nums">
                    {w.hits.filter((h) => h.found_by === "search").length}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted-foreground text-pretty">
                New work that bears on your result appears here with a follow-up you can start in
                one click.
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
