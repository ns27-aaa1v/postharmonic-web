import { SearchIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import type { Project } from "@/lib/research/types";

const MAX_FOLLOW_UP = 300;

function dateLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/* ── watch: the literature found after your run ────────────────────────── */
export function WatchView({ project, onAsk }: { project: Project; onAsk: (q: string) => void }) {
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

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-medium">Keenable Monitor</h2>
          {w.status === "checking" ? (
            <Spinner className="size-3" />
          ) : (
            <span aria-hidden className="size-2 rounded-full bg-green" />
          )}
        </div>
        <p className="text-xs tabular-nums text-muted-foreground">
          {count} new {count === 1 ? "paper" : "papers"} since your run
        </p>
      </header>

      {count === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No new papers yet.</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {w.hits.map((h) => {
            const monitor = h.found_by === "monitor";
            const Icon = monitor ? SparklesIcon : SearchIcon;
            const date = dateLabel(h.published_at);
            return (
              <li key={h.id} className="flex gap-4 rounded-xl border border-border bg-card p-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink">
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
                  className="shrink-0 self-start"
                  onClick={() =>
                    onAsk(`Follow up on "${h.title}": ${h.relevance_note}`.slice(0, MAX_FOLLOW_UP))
                  }
                >
                  Start follow-up
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
