import type { ReactNode } from "react";

/** A source id ("S3") as a small button that opens that source on the map. */
export function SourceRef({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      className="mx-0.5 inline-flex h-5 items-center rounded-sm border border-border px-1 align-baseline font-mono text-xs text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`Open source ${id}`}
    >
      {id}
    </button>
  );
}

/** Text with [S1]-style markers, the markers turned into SourceRef buttons. */
export function Cited({ text, onOpen }: { text: string; onOpen: (id: string) => void }) {
  const parts = text.split(/\[(S\d+)\]/);
  const out: ReactNode[] = [];
  parts.forEach((p, i) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: positional parts of one string, never reordered
    if (i % 2) out.push(<SourceRef key={`${p}-${i}`} id={p} onOpen={onOpen} />);
    else if (p) out.push(p);
  });
  return <>{out}</>;
}

/** The text with its [S1] markers removed, for places that cannot hold buttons. */
export const stripRefs = (text: string) => text.replace(/\s*\[S\d+\]/g, "").trim();
