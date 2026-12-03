import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ExternalLinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/research/api";
import type { Project, WatchHit } from "@/lib/research/types";
import { BrandMark } from "../brand";

/* stable 0–359 angle from a hit id, so a blip never moves between polls */
function angleFor(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 360;
}

/* 0 = newest (closest to the centre), 1 = oldest; list order when dates are missing or equal */
function recencyFractions(hits: WatchHit[]): number[] {
  const times = hits.map((h) => (h.published_at ? Date.parse(h.published_at) : Number.NaN));
  if (times.every((t) => !Number.isNaN(t)) && new Set(times).size > 1) {
    const max = Math.max(...times);
    const min = Math.min(...times);
    return times.map((t) => (max - t) / (max - min));
  }
  return hits.map((_, i) => (hits.length <= 1 ? 0 : i / (hits.length - 1)));
}

const shortLabel = (t: string) => {
  const w = t.trim().split(/\s+/);
  return w.length > 3 ? `${w.slice(0, 3).join(" ")}…` : w.join(" ");
};

function Radar({ hits }: { hits: WatchHit[] }) {
  const fractions = recencyFractions(hits);
  const monitor = hits.filter((h) => h.found_by === "monitor").length;
  return (
    <svg
      // 60 units of margin each side keep the outer labels inside the panel; font sizes are
      // viewBox units, which this width scales by about 2.
      viewBox="-60 0 320 200"
      role="img"
      aria-label={`Radar of ${hits.length} new papers: ${monitor} from the monitor, ${hits.length - monitor} from search. Newest sit closest to your run.`}
      className="mx-auto aspect-[8/5] w-full max-w-[560px]"
    >
      <circle cx={100} cy={100} r={90} className="fill-card" />
      {[30, 60, 90].map((r) => (
        <circle key={r} cx={100} cy={100} r={r} fill="none" style={{ stroke: "var(--line)" }} />
      ))}
      <path d="M100 10V190M10 100H190" style={{ stroke: "var(--line)" }} />
      <g
        className="animate-spin motion-reduce:animate-none"
        style={{ transformOrigin: "100px 100px", animationDuration: "6s" }}
      >
        <path
          d="M100 100 L30.1 42.1 A90 90 0 0 1 100 10 Z"
          style={{ fill: "var(--brand)", fillOpacity: 0.1 }}
        />
        <path d="M100 100V10" style={{ stroke: "var(--brand)" }} />
      </g>
      <circle cx={100} cy={100} r={2.5} className="fill-muted-foreground" />
      <text x={100} y={113} textAnchor="middle" fontSize={6.5} className="fill-muted-foreground">
        your run
      </text>
      {hits.map((h, i) => {
        const r = 40 + 28 * fractions[i];
        const th = ((angleFor(h.id) - 90) * Math.PI) / 180;
        const x = 100 + r * Math.cos(th);
        const y = 100 + r * Math.sin(th);
        const right = x > 100;
        return (
          <g key={h.id}>
            <circle
              cx={x}
              cy={y}
              r={3.5}
              strokeWidth={1.5}
              style={{
                fill: h.found_by === "monitor" ? "var(--brand)" : "var(--card)",
                stroke: "var(--brand)",
              }}
            />
            <text
              x={x + (right ? 6 : -6)}
              y={y + 2}
              textAnchor={right ? "start" : "end"}
              fontSize={7}
              className="fill-muted-foreground"
            >
              {shortLabel(h.title)}
            </text>
          </g>
        );
      })}
    </svg>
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

  const w = project.watch;
  if (w.status === "off")
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>A Keenable Monitor starts watching your topic when the run ends.</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const busy = w.status === "checking" || check.isPending;
  const count = w.hits.length;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BrandMark brand="keenable" size={16} />
          <h2 className="text-sm font-medium">Keenable Monitor</h2>
          {busy ? (
            <Spinner className="size-3" />
          ) : (
            <span aria-hidden className="size-2 rounded-full bg-green" />
          )}
          <span className="text-xs tabular-nums text-muted-foreground">
            {count} new {count === 1 ? "paper" : "papers"} since your run
          </span>
        </div>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => check.mutate()}>
          {check.isPending ? "Checking…" : "Check now"}
        </Button>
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
        <>
          <Radar hits={w.hits} />
          <ul className="flex flex-col gap-2">
            {w.hits.map((h) => (
              <li
                key={h.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                  >
                    {h.title}
                    <ExternalLinkIcon className="size-3 shrink-0" aria-hidden />
                  </a>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {h.found_by === "monitor"
                      ? "New paper · Keenable Monitor"
                      : "Recent paper · search"}
                    {h.published_at ? ` · ${new Date(h.published_at).toLocaleDateString()}` : ""}
                  </p>
                  <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
                    {h.relevance_note}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  disabled={follow.isPending}
                  onClick={() => follow.mutate(h.id)}
                >
                  {follow.isPending && follow.variables === h.id ? "Starting…" : "Start follow-up"}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
