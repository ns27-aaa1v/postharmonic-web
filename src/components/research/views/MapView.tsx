import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { shortName } from "@/components/research/Chat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import type { Project, Source } from "@/lib/research/types";

const W = 560;
const H = 420;
const CX = W / 2;
const CY = H / 2;
const INNER = { rx: 115, ry: 88 };
const OUTER = { rx: 150, ry: 170 };
const GHOSTS = 3;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/** The question cut down to about six words for the centre pill. */
function shortQuestion(q: string): string {
  const words = q.replace(/\?+$/, "").trim().split(/\s+/);
  return words.length > 4 ? `${words.slice(0, 4).join(" ")}…` : words.join(" ");
}

interface Slot {
  x: number;
  y: number;
  /** cos / sin of the slot's angle: which side of the centre it sits on. */
  cos: number;
  sin: number;
}

function ringSlots(n: number, r: { rx: number; ry: number }, phase: number): Slot[] {
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + phase + (2 * Math.PI * i) / n;
    return {
      x: CX + r.rx * Math.cos(a),
      y: CY + r.ry * Math.sin(a),
      cos: Math.cos(a),
      sin: Math.sin(a),
    };
  });
}

function markerSize(s: Source): number {
  return 12 + Math.round(((s.relevance ?? 5) / 10) * 4);
}

const LABEL_H = 22;
const CHAR_W = 6.6;
const MARKER_BOX = 28;
const PILL = { w: 140, h: 40 };

/** Right-half nodes label to the right, left-half to the left, so labels stay off the middle. */
const labelClass = (slot: Slot) =>
  slot.cos >= 0 ? "left-full ml-1.5 text-left" : "right-full mr-1.5 text-right";

/** Label width in px, clamped to the room between the marker and the panel edge. */
function labelWidth(text: string, x: number, right: boolean, w: number): number {
  const room = (right ? w - x : x) - 22;
  return Math.max(40, Math.min(text.length * CHAR_W + 12, room));
}

interface Box {
  x0: number;
  x1: number;
  y: number;
  half: number;
  fixed: boolean;
}

/**
 * Vertical offsets (px) that clear overlapping label boxes. Markers and the question pill are
 * obstacles that never move, so a label yields to them first.
 */
function separateLabels(
  labels: { x: number; y: number; right: boolean; text: string }[],
  w: number,
  h: number,
): number[] {
  const fixed: Box[] = [
    { x0: w / 2 - PILL.w / 2, x1: w / 2 + PILL.w / 2, y: h / 2, half: PILL.h / 2, fixed: true },
    ...labels.map(
      (l): Box => ({
        x0: l.x - MARKER_BOX / 2,
        x1: l.x + MARKER_BOX / 2,
        y: l.y,
        half: MARKER_BOX / 2,
        fixed: true,
      }),
    ),
  ];
  const moving = labels.map((l): Box => {
    const width = labelWidth(l.text, l.x, l.right, w);
    const start = l.right ? l.x + 12 : l.x - 12 - width;
    return { x0: start, x1: start + width, y: l.y, half: LABEL_H / 2, fixed: false };
  });
  const all = [...fixed, ...moving];
  for (let pass = 0; pass < 100; pass++) {
    let moved = false;
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];
        if (a.fixed && b.fixed) continue;
        if (a.x1 <= b.x0 || b.x1 <= a.x0) continue;
        const dy = b.y - a.y;
        const overlap = a.half + b.half + 2 - Math.abs(dy);
        if (overlap <= 0) continue;
        const dir = dy === 0 ? (i % 2 ? 1 : -1) : Math.sign(dy);
        const share = a.fixed || b.fixed ? 1 : 0.5;
        if (!a.fixed) a.y -= dir * overlap * share;
        if (!b.fixed) b.y += dir * overlap * share;
        moved = true;
      }
    for (const m of moving) m.y = Math.min(h - LABEL_H / 2, Math.max(LABEL_H / 2, m.y));
    if (!moved) break;
  }
  return moving.map((m, i) => m.y - labels[i].y);
}

const TOKEN = /\[(S\d+)\]/g;

/** Source pairs cited in the same hypothesis, evidence note or report paragraph. */
function coCitations(project: Project): { a: string; b: string; w: number }[] {
  const known = new Set(project.sources.map((s) => s.id));
  const groups = [
    ...(project.plan?.hypotheses ?? []).map((h) => h.text),
    ...(project.findings?.hypotheses ?? []).map((h) => h.evidence),
    ...(project.findings?.report_md ?? "").split(/\n\s*\n/),
  ];
  const weights = new Map<string, number>();
  for (const g of groups) {
    const ids = [...new Set([...g.matchAll(TOKEN)].map((m) => m[1]))].filter((i) => known.has(i));
    ids.sort();
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const k = `${ids[i]}|${ids[j]}`;
        weights.set(k, (weights.get(k) ?? 0) + 1);
      }
  }
  return [...weights].map(([k, w]) => {
    const [a, b] = k.split("|");
    return { a, b, w };
  });
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

/** Source name capped at 20 characters. */
function nodeLabel(s: Source): string {
  const name = shortName(s);
  return name.length > 20 ? `${name.slice(0, 19)}…` : name;
}

/** Entrance delay for the nth source to mount: 60ms steps, capped at 400ms. */
const staggerDelay = (i: number) => `${Math.min(i * 60, 400)}ms`;

function Marker({
  size,
  full,
  ghost,
  className = "",
  delay,
}: {
  size: number;
  full?: boolean;
  ghost?: boolean;
  className?: string;
  delay?: string;
}) {
  const cls = ghost
    ? "border border-dashed border-[var(--line-strong)]"
    : full
      ? "bg-brand"
      : "border-2 border-brand bg-card";
  return (
    <span
      className={`block shrink-0 rounded-full ${cls} ${className}`}
      style={{ width: size, height: size, animationDelay: delay }}
    />
  );
}

function RelevanceBar({ value }: { value: number }) {
  return (
    <div
      role="img"
      aria-label={`Relevance ${value} out of 10`}
      className="flex items-center gap-[3px]"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed ten segments
          key={i}
          className={`h-3 w-1.5 rounded-sm animate-in fade-in animation-duration-300 fill-mode-backwards motion-reduce:animate-none ${i < value ? "bg-brand" : "bg-muted"}`}
          style={{ animationDelay: `${i * 30}ms` }}
        />
      ))}
    </div>
  );
}

function Block({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm">{value}</span>
    </div>
  );
}

/* ── map: the evidence graph, with the selected source read beside it ───── */
export function MapView({
  project,
  selectedId,
  onSelect,
}: {
  project: Project;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const sources = [...project.sources].sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
  const sel: Source | null = sources.find((s) => s.id === selectedId) ?? null;
  const scanning = project.status === "mapping";
  const count = sources.length;
  const failedEmpty = project.status === "failed" && count === 0;
  const quote = sel?.quote.trim() ?? "";
  const keyLabel = sel && /\d/.test(sel.key_numbers) ? "Key numbers" : "Takeaway";

  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 720, h: 460 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedId && project.sources.length) onSelect(project.sources[0].id);
  }, [project.sources, selectedId, onSelect]);

  if (failedEmpty) {
    return (
      <Empty className="border-border">
        <EmptyHeader>
          <EmptyTitle>Mapping stopped</EmptyTitle>
          <EmptyDescription>
            {project.failure?.service && (
              <span className="block font-mono text-xs">{project.failure.service}</span>
            )}
            {project.failure?.message ?? "No sources could be mapped for this question."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const inner = sources.filter((s) => (s.relevance ?? 0) >= 8);
  const outer = sources.filter((s) => (s.relevance ?? 0) < 8);
  const outerN = outer.length + (scanning ? GHOSTS : 0);
  const innerSlots = ringSlots(inner.length, INNER, Math.PI / (inner.length || 1));
  const outerSlots = ringSlots(outerN, OUTER, 0);

  const placed = [
    ...inner.map((s, i) => ({ s, slot: innerSlots[i] })),
    ...outer.map((s, i) => ({ s, slot: outerSlots[i] })),
  ];
  const ghostSlots = outerSlots.slice(outer.length);
  const slotOf = new Map(placed.map(({ s, slot }) => [s.id, slot]));
  const edges = coCitations(project).filter((e) => slotOf.has(e.a) && slotOf.has(e.b));
  const maxEdge = Math.max(1, ...edges.map((e) => e.w));
  const texts = placed.map(({ s }) => `${s.id} ${nodeLabel(s)}`);
  const offsets = separateLabels(
    placed.map(({ slot }, i) => ({
      x: (slot.x / W) * size.w,
      y: (slot.y / H) * size.h,
      right: slot.cos >= 0,
      text: texts[i],
    })),
    size.w,
    size.h,
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative flex flex-col gap-3 rounded-xl border border-border bg-card p-3 animate-in fade-in duration-200 motion-reduce:animate-none">
          {scanning && (
            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Spinner className="size-3.5" />
              Searching with Keenable…
            </div>
          )}

          <div ref={stage} className="relative h-[max(460px,calc(100dvh-15rem))] w-full">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full"
              role="img"
              aria-label="Evidence map: sources arranged around the research question"
            >
              {[INNER, OUTER].map((r) => (
                <ellipse
                  key={r.rx}
                  cx={CX}
                  cy={CY}
                  rx={r.rx}
                  ry={r.ry}
                  fill="none"
                  stroke="var(--line)"
                  strokeDasharray="2 4"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {edges.map((e) => {
                const a = slotOf.get(e.a) as Slot;
                const b = slotOf.get(e.b) as Slot;
                const lit = sel?.id === e.a || sel?.id === e.b;
                return (
                  <line
                    key={`${e.a}${e.b}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    style={{ stroke: lit ? "var(--brand)" : "var(--line-strong)" }}
                    strokeWidth={1 + (2 * e.w) / maxEdge}
                    strokeOpacity={lit ? 0.8 : 0.45}
                    strokeDasharray="4 3"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              {placed.map(({ s, slot }, i) => {
                const selected = sel?.id === s.id;
                return (
                  <line
                    key={s.id}
                    x1={CX}
                    y1={CY}
                    x2={slot.x}
                    y2={slot.y}
                    className="animate-in fade-in animation-duration-300 ease-out fill-mode-backwards transition-[stroke] duration-200 motion-reduce:animate-none motion-reduce:transition-none"
                    style={{
                      stroke: selected ? "var(--brand)" : "var(--line-strong)",
                      animationDelay: staggerDelay(i),
                    }}
                    strokeWidth={selected ? 1.5 : 1}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </svg>

            <div className="absolute top-1/2 left-1/2 z-10 max-w-[24%] line-clamp-2 -translate-x-1/2 -translate-y-1/2 animate-in fade-in zoom-in-95 animation-duration-300 ease-out fill-mode-backwards rounded-full border border-border bg-background px-3 py-1.5 text-center text-xs font-medium motion-reduce:animate-none">
              {shortQuestion(project.question)}
            </div>

            {placed.map(({ s, slot }, i) => {
              const selected = sel?.id === s.id;
              const delay = staggerDelay(i);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${s.id} ${s.title}`}
                  onClick={() => onSelect(s.id)}
                  className="group absolute z-20 flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none transition-[left,top] duration-500 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                  style={{ left: pct(slot.x, W), top: pct(slot.y, H) }}
                >
                  <Marker
                    size={markerSize(s)}
                    full={s.read_depth === "full"}
                    delay={delay}
                    className="animate-in fade-in zoom-in-50 animation-duration-300 ease-out fill-mode-backwards transition-[transform,scale] duration-150 hover:scale-110 active:scale-95 motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
                  />
                  <span
                    style={{
                      top: `calc(50% + ${offsets[i]}px)`,
                      width: labelWidth(texts[i], (slot.x / W) * size.w, slot.cos >= 0, size.w),
                      animationDelay: delay,
                    }}
                    className={`pointer-events-none absolute -translate-y-1/2 truncate animate-in fade-in slide-in-from-bottom-2 animation-duration-300 ease-out fill-mode-backwards transition-colors duration-150 motion-reduce:animate-none motion-reduce:transition-none rounded-md px-1.5 py-0.5 text-xs leading-tight ${labelClass(slot)} ${
                      selected
                        ? "bg-brand-tint font-medium text-foreground"
                        : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  >
                    <span className="font-mono tabular-nums">{s.id}</span> {nodeLabel(s)}
                  </span>
                </button>
              );
            })}

            {ghostSlots.map((slot) => (
              <span
                key={`${slot.x.toFixed(1)}-${slot.y.toFixed(1)}`}
                aria-hidden="true"
                className="absolute z-20 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: pct(slot.x, W), top: pct(slot.y, H) }}
              >
                <Marker size={12} ghost />
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 px-1 text-xs whitespace-nowrap text-muted-foreground">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-brand" />
                read in full
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-2 border-brand" />
                abstract only
              </span>
            </div>
            <span className="tabular-nums">
              {count} {count === 1 ? "source" : "sources"} · Keenable Search
            </span>
          </div>
        </div>

        <aside className="min-w-0 self-start">
          {sel ? (
            <div
              key={sel.id}
              className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 lg:sticky lg:top-0 self-start animate-in fade-in slide-in-from-bottom-2 animation-duration-300 ease-out fill-mode-backwards motion-reduce:animate-none"
            >
              <p className="text-xs text-muted-foreground">Selected source</p>
              <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{sel.id}</span>
                <span className="truncate">{hostOf(sel.url)}</span>
              </div>
              <h2 className="line-clamp-3 text-sm font-medium">{sel.title}</h2>
              <div className="flex flex-col gap-3">
                <Block label="Claim" value={sel.claim} />
                <Block label="Method" value={sel.method} />
                <Block label={keyLabel} value={sel.key_numbers} />
              </div>
              {quote && (
                <div className="flex flex-col gap-1.5">
                  <blockquote className="rounded-md bg-muted p-3 text-sm italic">
                    {quote}
                  </blockquote>
                  {sel.quote_verified && (
                    <span className="text-xs text-green">Quote checked in the text</span>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="outline">
                  {sel.read_depth === "full" ? "read in full" : "abstract only"}
                </Badge>
                {sel.relevance != null && <RelevanceBar value={sel.relevance} />}
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  className="transition-[transform,scale] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
                  render={<a href={sel.url} target="_blank" rel="noreferrer" />}
                >
                  Open paper
                </Button>
              </div>
            </div>
          ) : (
            <Empty className="border-border">
              <EmptyHeader>
                <EmptyTitle>
                  {scanning ? "Sources appear as they are read" : "No source selected"}
                </EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </aside>
      </div>
    </div>
  );
}
