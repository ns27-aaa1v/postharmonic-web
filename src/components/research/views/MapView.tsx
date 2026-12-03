import { useEffect } from "react";
import { shortName } from "@/components/research/Chat";
import { Fold } from "@/components/research/Fold";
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
const OUTER = { rx: 200, ry: 170 };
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

/** Label placement away from the centre: sides when off-axis, above/below near the axis. */
function labelClass(slot: Slot): string {
  // nodes far out on the left or right label underneath, where there is room
  if (Math.abs(slot.cos) < 0.3) {
    return slot.sin < 0
      ? "bottom-full left-1/2 mb-1 -translate-x-1/2 text-center"
      : "top-full left-1/2 mt-1 -translate-x-1/2 text-center";
  }
  return slot.cos > 0
    ? "left-full top-1/2 ml-1.5 -translate-y-1/2 text-left"
    : "right-full top-1/2 mr-1.5 -translate-y-1/2 text-right";
}

/** Side labels shrink to the room left between the node and the panel edge. */
function labelMaxWidth(slot: Slot): number {
  if (Math.abs(slot.cos) < 0.3) return 120;
  const room = slot.cos > 0 ? W - slot.x : slot.x;
  return Math.max(110, Math.min(140, room - 14));
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

/** A node label short enough to sit beside a marker: "LoRA Learns", "Character-level". */
function nodeLabel(s: Source): string {
  const name = shortName(s);
  if (name.length <= 14) return name;
  const two = name.split(" ").slice(0, 2).join(" ");
  return two.length <= 14 ? two : name.split(" ")[0];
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

          <div className="relative h-[max(460px,calc(100dvh-15rem))] w-full">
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
                    style={{ maxWidth: labelMaxWidth(slot), animationDelay: delay }}
                    className={`pointer-events-none absolute w-max line-clamp-2 text-balance animate-in fade-in slide-in-from-bottom-2 animation-duration-300 ease-out fill-mode-backwards transition-colors duration-150 motion-reduce:animate-none motion-reduce:transition-none rounded-md px-1.5 py-0.5 text-xs leading-tight ${labelClass(slot)} ${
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
              <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="truncate">
                  <span className="mr-2 font-mono tabular-nums">{sel.id}</span>
                  {hostOf(sel.url)}
                </span>
                {sel.relevance != null && <RelevanceBar value={sel.relevance} />}
              </div>
              <h2 className="line-clamp-3 text-sm font-medium">{sel.title}</h2>
              <p className="text-sm text-pretty">{sel.claim}</p>
              <Block label={keyLabel} value={sel.key_numbers} />
              <Fold label={quote ? "Method and quote" : "Method"}>
                <div className="flex flex-col gap-3 pt-2 pb-1">
                  <p className="text-sm text-muted-foreground">{sel.method}</p>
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
                </div>
              </Fold>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="outline">
                  {sel.read_depth === "full" ? "read in full" : "abstract only"}
                </Badge>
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
