import type { ReactNode } from "react";

/** A source id ("S3") as a small button that opens that source on the map. */
export function SourceRef({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      className="mx-0.5 inline-flex h-5 items-center rounded-sm border border-border px-1 align-baseline font-mono text-xs text-foreground transition-[transform,scale,background-color,border-color] duration-150 ease-out hover:scale-105 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100 hover:border-brand/50 hover:bg-brand-tint focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`Open source ${id}`}
    >
      {id}
    </button>
  );
}

/** A result reference ("E1:exact_match"): the experiment and metric a number came from. */
function ResultRef({ id }: { id: string }) {
  const [exp, metric] = id.split(":");
  return (
    <span
      className="mx-0.5 inline-flex h-5 items-center gap-1 rounded-sm bg-muted px-1 align-baseline font-mono text-xs text-muted-foreground"
      title={metric ? `${exp}, ${metric.replace(/_/g, " ")}` : exp}
    >
      {exp}
    </span>
  );
}

const REF = /\[(S\d+|E\d+(?::[\w.-]+)?)\]/;

/** Text with [S1] and [E1:metric] markers, turned into source buttons and result tags. */
export function Cited({ text, onOpen }: { text: string; onOpen: (id: string) => void }) {
  const parts = text.split(new RegExp(REF.source, "g"));
  const out: ReactNode[] = [];
  parts.forEach((p, i) => {
    if (i % 2 === 0) {
      if (p) out.push(p.replace(/\*\*(.+?)\*\*/g, "$1"));
    } else if (p.startsWith("S")) {
      // biome-ignore lint/suspicious/noArrayIndexKey: positional parts of one string, never reordered
      out.push(<SourceRef key={`${p}-${i}`} id={p} onOpen={onOpen} />);
    } else {
      // biome-ignore lint/suspicious/noArrayIndexKey: positional parts of one string, never reordered
      out.push(<ResultRef key={`${p}-${i}`} id={p} />);
    }
  });
  return <>{out}</>;
}

/** The text with its [S1] / [E1:metric] markers removed, for places that cannot hold them. */
export const stripRefs = (text: string) =>
  text
    .replace(/\s*\[(S\d+|E\d+(?::[\w.-]+)?)\]/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .trim();

/** A markdown report as paragraphs: headings dropped (the page has its own), refs kept. */
export const paragraphs = (md: string) =>
  md
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith("#"));
