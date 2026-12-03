import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Event, Graph, GraphNode, Media, Project } from "@/client";
import { getGraphOptions, jobLogOptions } from "@/client/@tanstack/react-query.gen";

const LIVE: Project["status"][] = ["mapping", "planning", "running"];

const COLUMNS: GraphNode["kind"][] = ["hypothesis", "sandbox", "experiment", "job", "artifact"];
// The sandbox is the showpiece (its live sim), so it is the big card; hypotheses and
// experiments are compact.
const SIZE: Record<string, { w: number; h: number }> = {
  hypothesis: { w: 170, h: 104 },
  sandbox: { w: 360, h: 260 },
  experiment: { w: 170, h: 104 },
  job: { w: 220, h: 128 },
  artifact: { w: 170, h: 104 },
};
const sizeOf = (kind: string) => SIZE[kind] ?? { w: 220, h: 128 };
const GAP_X = 50;
const GAP_Y = 20;
const PAD = 12;

const isVideo = (m: Media) => /\.(mp4|webm)$/i.test(m.name);
const RUNNING = ["running", "starting"];

function tone(status?: string | null) {
  if (!status) return "border-line";
  if (["done", "saved", "supported"].includes(status)) return "border-green";
  if (["failed", "refuted"].includes(status)) return "border-red";
  if (RUNNING.includes(status)) return "border-brand";
  return "border-line";
}

function Dot({ status }: { status?: string | null }) {
  const color = !status
    ? "bg-ink-3"
    : ["done", "saved", "supported"].includes(status)
      ? "bg-green"
      : ["failed", "refuted"].includes(status)
        ? "bg-red"
        : RUNNING.includes(status)
          ? "animate-pulse bg-brand"
          : "bg-ink-3";
  return <span className={`size-1.5 shrink-0 rounded-full ${color}`} />;
}

/** The track a sandbox node stands for: "sandbox:T1" → "T1". */
const trackOf = (id: string) => id.replace(/^sandbox:/, "");
/** Agent events belong to a track; a single run has no track and is T1. */
const eventTrack = (e: Event) => e.track ?? "T1";

/** The agent's tool calls arrive as type "tool" with a JSON body; a shell call has `command`. */
const isTool = (e: Event) => e.source === "agent" && (e.type === "tool" || e.type === "tool_call");
const commandOf = (e: Event) => {
  try {
    const body = JSON.parse(e.message) as Record<string, unknown>;
    const cmd = body.command ?? body.file_path ?? body.pattern ?? body.url;
    return typeof cmd === "string" ? cmd : e.message;
  } catch {
    // Tool inputs are cut at 500 characters, so the JSON may not close: take the command's start.
    const m = /"command":\s*"((?:[^"\\]|\\.)*)/.exec(e.message);
    return m ? m[1].replace(/\\n/g, "\n").replace(/\\"/g, '"') : e.message;
  }
};

function agentCommands(events: Event[], sandboxId: string) {
  const t = trackOf(sandboxId);
  return events.filter((e) => isTool(e) && eventTrack(e) === t);
}

function MiniTerm({ lines, tall }: { lines: string[]; tall?: boolean }) {
  return (
    <pre
      className={`mt-1.5 ${tall ? "min-h-0 flex-1" : "h-[52px]"} overflow-hidden whitespace-pre-wrap break-all rounded-sm bg-black px-1.5 py-1 font-mono text-[10px] text-[#86efac] leading-[12px]`}
    >
      {lines.length ? lines.join("\n") : "…"}
    </pre>
  );
}

function JobMini({ project, node }: { project: Project; node: GraphNode }) {
  const live = RUNNING.includes(node.status ?? "");
  const log = useQuery({
    ...jobLogOptions({ path: { project_id: project.id, job_id: node.label } }),
    refetchInterval: live ? 3_000 : false,
  });
  const tail = (log.data?.text ?? "").trimEnd().split("\n").filter(Boolean).slice(-3);
  const cmd = log.data?.command;
  return <MiniTerm lines={[...(cmd ? [`$ ${cmd}`] : []), ...tail]} />;
}

/** The simulation running in a sandbox, live: the newest frame it rendered (mj.py writes
 * out/live.jpg in real time), polled twice a second. Shows `fallback` until a frame exists. */
function LiveSim({
  projectId,
  track,
  className,
  fallback,
}: {
  projectId: string;
  track: string;
  className: string;
  fallback: ReactNode;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let shown: string | null = null;
    const tick = async () => {
      try {
        const r = await fetch(`/api/projects/${projectId}/sandboxes/${track}/frame`, {
          cache: "no-store",
        });
        if (!r.ok || !alive) return;
        const url = URL.createObjectURL(await r.blob());
        if (shown) URL.revokeObjectURL(shown);
        shown = url;
        setSrc(url);
      } catch {
        // the sandbox is between frames or gone; keep the last one
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => {
      alive = false;
      clearInterval(id);
      if (shown) URL.revokeObjectURL(shown);
    };
  }, [projectId, track]);
  if (!src) return <>{fallback}</>;
  return (
    <div className="relative">
      <img src={src} alt={`Simulation running in sandbox ${track}`} className={className} />
      <span className="absolute top-1 left-1 flex items-center gap-1 rounded-sm bg-black/60 px-1 font-mono text-[9px] text-[#fff]">
        <span className="size-1.5 animate-pulse rounded-full bg-[#ef4444]" /> live sim
      </span>
    </div>
  );
}

function NodeVisual({
  project,
  node,
  media,
  events,
}: {
  project: Project;
  node: GraphNode;
  media: Media[];
  events: Event[];
}) {
  if (node.kind === "experiment") {
    const video = media.find((m) => m.experiment_id === node.id && isVideo(m));
    if (video)
      return (
        <video
          src={video.url}
          muted
          autoPlay
          loop
          playsInline
          className="mt-1.5 h-[52px] w-full rounded-sm bg-black object-cover"
        />
      );
    const metric = node.summary.split("; ")[1];
    return (
      <p className="mt-1.5 line-clamp-2 font-mono text-[11px] text-ink-2">
        {metric ?? node.summary}
      </p>
    );
  }
  if (node.kind === "job") return <JobMini project={project} node={node} />;
  if (node.kind === "sandbox") {
    const term = (
      <MiniTerm
        tall
        lines={agentCommands(events, node.id)
          .slice(-14)
          .map((e) => `$ ${commandOf(e).split("\n")[0]}`)}
      />
    );
    return RUNNING.includes(node.status ?? "") ? (
      <LiveSim
        projectId={project.id}
        track={trackOf(node.id)}
        className="mt-1.5 h-[196px] w-full rounded-sm bg-black object-contain"
        fallback={term}
      />
    ) : (
      term
    );
  }
  if (node.kind === "hypothesis")
    return (
      <span
        className={`mt-1.5 inline-flex h-5 items-center rounded-md border px-1.5 font-mono text-[11px] ${tone(node.status)} text-ink-2`}
      >
        {node.status ?? "undecided"}
      </span>
    );
  if (node.kind === "artifact") {
    const size = Number(node.stats?.size ?? 0);
    return (
      <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-ink-2">
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
          <path
            d="M8 1 14 4.5v7L8 15 2 11.5v-7Z M2 4.5 8 8l6-3.5 M8 8v7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        model · {(size / 1e6).toFixed(1)} MB
      </p>
    );
  }
  return null;
}

function layout(g: Graph) {
  const pos = new Map<string, { x: number; y: number; w: number; h: number }>();
  const cols = COLUMNS.map((k) => g.nodes.filter((n) => n.kind === k)).filter((c) => c.length);
  // Rows share one height (the tallest card present), and smaller cards sit centred in theirs,
  // so a hypothesis lines up with its sandbox.
  const rowH = Math.max(...cols.map((c) => sizeOf(c[0].kind).h)) + GAP_Y;
  let x = PAD;
  for (const col of cols) {
    const { w, h } = sizeOf(col[0].kind);
    col.forEach((n, ri) => {
      pos.set(n.id, { x, y: PAD + ri * rowH + (rowH - GAP_Y - h) / 2, w, h });
    });
    x += w + GAP_X;
  }
  const rows = Math.max(1, ...cols.map((c) => c.length));
  return {
    nodes: cols.flat(),
    pos,
    width: x - GAP_X + PAD,
    height: PAD * 2 + rows * rowH - GAP_Y,
  };
}

function Terminal({ text, live }: { text: string; live?: boolean }) {
  const ref = useRef<HTMLPreElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on new text
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [text]);
  return (
    <div className="relative">
      {live && (
        <span className="absolute top-2 right-3 flex items-center gap-1 rounded-md bg-brand px-1.5 font-mono text-[10px] text-[#fff]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#fff]" /> live
        </span>
      )}
      <pre
        ref={ref}
        className="max-h-96 min-h-32 overflow-auto whitespace-pre-wrap break-all rounded-sm bg-black p-3 font-mono text-[11px] text-[#86efac] leading-4"
      >
        {text || "(no output yet)"}
      </pre>
    </div>
  );
}

function JobViewer({ project, node }: { project: Project; node: GraphNode }) {
  const running = RUNNING.includes(node.status ?? "");
  const log = useQuery({
    ...jobLogOptions({ path: { project_id: project.id, job_id: node.label } }),
    refetchInterval: (q) => (q.state.data?.live || running ? 2_000 : false),
  });
  if (log.isPending) return <p className="text-ink-3">Loading log…</p>;
  if (log.isError || !log.data) return <p className="text-red">Could not load the log.</p>;
  const d = log.data;
  return <Terminal live={d.live} text={`${d.command ? `$ ${d.command}\n` : ""}${d.text}`} />;
}

function SandboxViewer({
  project,
  g,
  node,
  events,
}: {
  project: Project;
  g: Graph;
  node: GraphNode;
  events: Event[];
}) {
  const t = trackOf(node.id);
  const summary = g.sandboxes.find((s) => s.id === t);
  const lines = events
    .filter((e) => eventTrack(e) === t && (isTool(e) || e.source === "run"))
    .map((e) => (e.source === "agent" ? `$ ${commandOf(e)}` : `  # ${e.message}`));
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] text-ink-2">{summary?.summary ?? node.summary}</p>
      {RUNNING.includes(node.status ?? "") && (
        <LiveSim
          projectId={project.id}
          track={t}
          className="aspect-[4/3] w-full rounded-sm bg-black object-contain"
          fallback={null}
        />
      )}
      <Terminal live={RUNNING.includes(node.status ?? "")} text={lines.join("\n")} />
    </div>
  );
}

function Viewer({
  project,
  g,
  node,
  media,
  events,
  onClose,
}: {
  project: Project;
  g: Graph;
  node: GraphNode;
  media: Media[];
  events: Event[];
  onClose: () => void;
}) {
  const videos = media.filter((m) => m.experiment_id === node.id && isVideo(m));
  return (
    <section className="rounded-xl border border-line bg-surface p-3">
      <div className="mb-2 flex items-center gap-2">
        <Dot status={node.status} />
        <span className="font-mono text-[11px] text-ink-3">{node.kind}</span>
        <h3 className="truncate font-medium text-[13px] text-ink">{node.label}</h3>
        {node.status && <span className="font-mono text-[11px] text-ink-3">{node.status}</span>}
        <button
          type="button"
          onClick={onClose}
          className="ml-auto rounded-md px-1.5 text-[12px] text-ink-3 hover:bg-hover hover:text-ink"
        >
          Close
        </button>
      </div>
      {node.kind === "experiment" && (
        <div className="flex flex-col gap-2">
          {videos.map((v) => (
            <figure key={v.url} className="flex flex-col gap-1">
              <video
                src={v.url}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-h-[480px] w-full rounded-sm bg-black"
              />
              <figcaption className="font-mono text-[11px] text-ink-3">{v.name}</figcaption>
            </figure>
          ))}
          <p className="text-[12px] text-ink-2">{node.summary}</p>
        </div>
      )}
      {node.kind === "job" && <JobViewer project={project} node={node} />}
      {node.kind === "sandbox" && (
        <SandboxViewer project={project} g={g} node={node} events={events} />
      )}
      {(node.kind === "hypothesis" || node.kind === "artifact") && (
        <p className="text-[12px] text-ink-2">{node.summary}</p>
      )}
    </section>
  );
}

export function GraphSection({ project, events }: { project: Project; events: Event[] }) {
  const live = LIVE.includes(project.status);
  const graph = useQuery({
    ...getGraphOptions({ path: { project_id: project.id } }),
    refetchInterval: live ? 3_000 : false,
  });
  const [selected, setSelected] = useState<string | null>(null);
  if (graph.isPending) return <p className="text-ink-3">Loading graph…</p>;
  if (graph.isError || !graph.data) return <p className="text-red">Could not load the graph.</p>;
  const g = graph.data;
  const media = project.findings?.media ?? [];
  const { nodes, pos, width, height } = layout(g);
  const edges = g.edges.filter((e) => pos.has(e.source) && pos.has(e.target));
  const current = nodes.find((n) => n.id === selected);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-auto rounded-xl border border-line bg-inset">
        <div className="relative" style={{ width, height }}>
          <svg
            width={width}
            height={height}
            className="pointer-events-none absolute inset-0 text-ink-3"
            aria-hidden="true"
          >
            {edges.map((e) => {
              const a = pos.get(e.source);
              const b = pos.get(e.target);
              if (!a || !b) return null;
              const x1 = a.x + a.w;
              const y1 = a.y + a.h / 2;
              const x2 = b.x;
              const y2 = b.y + b.h / 2;
              // Same column (rare): bend out to the right.
              const dx = x2 > x1 ? (x2 - x1) / 2 : 60;
              return (
                <path
                  key={`${e.source}-${e.target}`}
                  d={`M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.5}
                  strokeWidth={1.25}
                />
              );
            })}
          </svg>
          {nodes.map((n) => {
            const p = pos.get(n.id);
            if (!p) return null;
            return (
              <button
                type="button"
                key={n.id}
                onClick={() => setSelected(n.id === selected ? null : n.id)}
                style={{ left: p.x, top: p.y, width: p.w, height: p.h }}
                className={`absolute flex flex-col overflow-hidden rounded-lg border bg-surface p-2 text-left transition-shadow hover:shadow-md ${tone(n.status)} ${n.id === selected ? "ring-2 ring-brand" : ""}`}
              >
                <div className="flex items-center gap-1.5">
                  <Dot status={n.status} />
                  <span className="font-mono text-[10px] text-ink-3 uppercase">{n.kind}</span>
                  {n.status && (
                    <span className="ml-auto font-mono text-[10px] text-ink-3">{n.status}</span>
                  )}
                </div>
                <p
                  className={`mt-0.5 ${p.w < 200 ? "line-clamp-1" : "line-clamp-2"} font-medium text-[12px] text-ink leading-4`}
                  title={n.label}
                >
                  {n.label}
                </p>
                <NodeVisual project={project} node={n} media={media} events={events} />
              </button>
            );
          })}
        </div>
      </div>
      {current && (
        <Viewer
          project={project}
          g={g}
          node={current}
          media={media}
          events={events}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
