import {
  ArrowUpIcon,
  ChevronRightIcon,
  FileTextIcon,
  ListChecksIcon,
  PlayIcon,
  RadarIcon,
  SearchIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import LatticeLoader from "@/components/reactbits/LatticeLoader";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { Project, RunEvent, Shortfall, Source } from "@/lib/research/types";
import { BRANDS, type Brand, BrandMark, classifyEvent } from "./brand";
import { type Attachment, AttachmentChips, Connectors } from "./Connectors";
import { paragraphs, stripRefs } from "./cite";

const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;
/** "LoRA: Low-Rank Adaptation…" → "LoRA"; long titles keep their first three words. */
export const shortName = (s: Source) =>
  s.title.includes(":") ? s.title.split(":")[0] : s.title.split(" ").slice(0, 3).join(" ");

function You({ children }: { children: ReactNode }) {
  return (
    <div className="ml-auto w-fit max-w-[88%] rounded-2xl bg-muted px-4 py-2.5 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100">
      {children}
    </div>
  );
}

/** One agent turn: prose, and a quiet working line while it is live. */
function Agent({ children, live }: { children: ReactNode; live?: boolean }) {
  return (
    <div className="min-w-0 space-y-3 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-backwards motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100">
      {children}
      {live && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-3" /> Working
        </p>
      )}
    </div>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Which sponsor services did the work, with a count each, from the run's events. */
function ServiceLine({ events }: { events: RunEvent[] }) {
  let searches = 0;
  let fetches = 0;
  let jobs = 0;
  let steps = 0;
  for (const ev of events) {
    const c = classifyEvent(ev);
    if (c.brand === "keenable") c.label === "Fetch" ? fetches++ : searches++;
    else if (c.brand === "verda" && c.label === "GPU job") jobs++;
    else if (c.brand === "claude") steps++;
  }
  const rows: { brand: Brand; text: string }[] = [];
  if (searches + fetches)
    rows.push({
      brand: "keenable",
      text: [
        searches && plural(searches, "search", "searches"),
        fetches && plural(fetches, "fetch", "fetches"),
      ]
        .filter(Boolean)
        .join(", "),
    });
  if (jobs) rows.push({ brand: "verda", text: plural(jobs, "GPU job") });
  if (steps) rows.push({ brand: "claude", text: plural(steps, "agent step") });
  if (!rows.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {rows.map((r) => (
        <span key={r.brand} className="inline-flex items-center gap-1.5">
          <BrandMark brand={r.brand} />
          {BRANDS[r.brand].name} · {r.text}
        </span>
      ))}
    </p>
  );
}

/** A finished piece of work as a compact card that opens its view on the right. */
function Activity({
  icon,
  title,
  meta,
  brands,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  meta: string;
  brands?: Brand[];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-left transition-[transform,scale,background-color,border-color] duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] animate-in fade-in slide-in-from-bottom-2 animation-duration-300 hover:border-brand/40 hover:bg-brand-tint motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-background group-hover:text-brand-ink [&_svg]:size-4">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {brands?.map((b) => (
            <BrandMark key={b} brand={b} />
          ))}
          <span className="truncate">{meta}</span>
        </span>
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

export function Chat({
  project,
  events,
  onApprove,
  approving,
  shortfall,
  onCheckout,
  onAsk,
  onShow,
  demo,
}: {
  project: Project;
  events: RunEvent[];
  onApprove: () => void;
  approving: boolean;
  shortfall: Shortfall | null;
  onCheckout: () => void;
  onAsk: (q: string) => void;
  onShow: (tab: string) => void;
  onOpenSource: (id: string) => void;
  demo?: boolean;
}) {
  const end = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const { status, sources, plan, run, findings, watch } = project;
  const done = status === "done";
  const gpuMin = run ? (run.gpu_seconds / 60).toFixed(1) : "0";
  const estMin = plan?.experiments.reduce((n, e) => n + e.est_gpu_minutes, 0) ?? 0;
  const stage = ["mapping", "planning", "planned", "running", "done"].indexOf(status);
  const busy = status === "mapping" || status === "planning" || status === "running";
  const tooShort = draft.trim().length > 0 && draft.trim().length < 10;
  const full = sources.filter((x) => x.read_depth === "full").length;
  const finished =
    run?.experiments.filter((e) => e.status === "done" || (done && e.status !== "failed")).length ??
    0;
  const count = (v: string) => findings?.hypotheses.filter((h) => h.verdict === v).length ?? 0;
  const headline = findings
    ? stripRefs(paragraphs(findings.report_md)[0] ?? "").split(/(?<=\.)\s/)[0]
    : undefined;

  // biome-ignore lint/correctness/useExhaustiveDependencies: these are the triggers for following new messages
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [sources.length, status, events.length, watch.hits.length]);

  return (
    <section
      className="ph-chat-glow flex min-h-0 min-w-0 flex-col border-border md:border-r"
      aria-label="Conversation"
    >
      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 pt-6 pb-10" aria-live="polite">
        <You>
          {project.question}
          {files.length > 0 && (
            <span className="mt-1.5 block text-xs text-muted-foreground">
              with {files.length} attached {files.length === 1 ? "file" : "files"}
            </span>
          )}
        </You>

        <Agent live={status === "mapping"}>
          {status === "mapping" ? (
            <p>
              Searching the literature with Keenable and reading what comes back. {sources.length}{" "}
              {sources.length === 1 ? "source" : "sources"} so far.
            </p>
          ) : sources.length === 0 ? (
            <p>I could not map this question: the search did not return any sources.</p>
          ) : (
            <>
              <p>
                I read {sources.length} sources on this question, {full} of them in full.
              </p>
              <Activity
                icon={<SearchIcon />}
                title="Mapped what is known"
                meta={`${sources.length} sources · Keenable Search`}
                brands={["keenable"]}
                onClick={() => onShow("map")}
              />
            </>
          )}
        </Agent>

        {stage >= 1 && (
          <Agent live={status === "planning"}>
            {!plan ? (
              status === "planning" ? (
                <LatticeLoader
                  label="Writing the plan"
                  color="var(--brand)"
                  className="text-muted-foreground"
                />
              ) : (
                <p>Turning what is known into hypotheses and experiments.</p>
              )
            ) : (
              <>
                <p>
                  Here is a plan to test it: {plan.hypotheses.length} hypotheses and{" "}
                  {plan.experiments.length} experiments, about {estMin} GPU minutes on an H100.
                </p>
                <Activity
                  icon={<ListChecksIcon />}
                  title="Wrote a plan"
                  meta={`${eur(plan.est_credits)} · ${plan.experiments.length} experiments · Verda Inference`}
                  brands={["verda"]}
                  onClick={() => onShow("plan")}
                />
                {status === "planned" && !shortfall && (
                  <div className="space-y-2 pt-1">
                    <Button size="lg" onClick={onApprove} disabled={approving}>
                      {approving
                        ? "Starting the run…"
                        : `Approve and run · ${eur(plan.est_credits)}`}
                    </Button>
                    {plan.reserve_credits > plan.est_credits && (
                      <p className="text-xs text-muted-foreground">
                        Holds up to {plan.reserve_credits} credits while it runs. You pay for what
                        it uses.
                      </p>
                    )}
                  </div>
                )}
                {shortfall && (
                  <div className="space-y-3 rounded-xl border border-border bg-card p-3">
                    <p>
                      You need {shortfall.shortfall} more credits: {shortfall.available} available,{" "}
                      {shortfall.required} needed.
                    </p>
                    <Button onClick={onCheckout}>Buy credits with CREEM</Button>
                  </div>
                )}
              </>
            )}
          </Agent>
        )}

        {run && <You>Approved. Up to {run.credits_reserved} credits held.</You>}

        {run && (
          <Agent live={status === "running"}>
            <p>
              {done
                ? `All ${run.experiments.length} experiments finished in ${gpuMin} GPU minutes.`
                : `Running on an H100: ${finished} of ${run.experiments.length} experiments done, ${gpuMin} GPU minutes so far.`}
            </p>
            <ServiceLine events={events} />
            <Activity
              icon={<PlayIcon />}
              title={done ? "Ran the experiments" : "Running the experiments"}
              meta={`${finished}/${run.experiments.length} done · Boat VM · Verda H100`}
              brands={["claude", "boat", "verda"]}
              onClick={() => onShow("run")}
            />
          </Agent>
        )}

        {findings && run && (
          <Agent>
            {headline && <p>{headline}</p>}
            <Activity
              icon={<FileTextIcon />}
              title="Wrote the findings"
              meta={[
                count("supported") && `${count("supported")} supported`,
                count("inconclusive") && `${count("inconclusive")} inconclusive`,
                count("refuted") && `${count("refuted")} refuted`,
                run.credits_charged != null && `${eur(run.credits_charged)} charged`,
              ]
                .filter(Boolean)
                .join(" · ")}
              onClick={() => onShow("findings")}
            />
          </Agent>
        )}

        {watch.status !== "off" && (
          <Agent live={watch.status === "checking"}>
            {watch.status === "checking" ? (
              <p>Setting up a Keenable Monitor on your topic.</p>
            ) : (
              <Activity
                icon={<RadarIcon />}
                title="Watching your topic"
                meta={`${watch.hits.length} new ${watch.hits.length === 1 ? "paper" : "papers"} · Keenable Monitor`}
                brands={["keenable"]}
                onClick={() => onShow("watch")}
              />
            )}
          </Agent>
        )}

        {project.failure && (
          <Agent>
            <p className="text-red">
              {project.failure.service} failed while {project.failure.stage}:{" "}
              {project.failure.message}
            </p>
          </Agent>
        )}
        <div ref={end} />
      </div>

      <div className="p-4 pt-0">
        <AttachmentChips
          files={files}
          onRemove={(i) => setFiles(files.filter((_, k) => k !== i))}
        />
        <form
          className="rounded-2xl border border-border bg-card p-2 transition-colors focus-within:border-brand/50"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && draft.trim().length >= 10) onAsk(draft.trim());
          }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              busy ? "You can ask again when this run ends" : "Ask a follow-up or a new question"
            }
            aria-label="Research question"
            aria-describedby="ph-hint"
            disabled={busy}
            rows={2}
            className="block w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <div className="flex items-center justify-between">
            <Connectors demo={demo} files={files} onFiles={setFiles} />
            <Button
              type="submit"
              size="icon"
              aria-label="Ask"
              disabled={busy || draft.trim().length < 10}
            >
              <ArrowUpIcon />
            </Button>
          </div>
        </form>
        <p id="ph-hint" className="mt-1.5 min-h-4 px-1 text-xs text-muted-foreground">
          {tooShort ? "Add a few more words so the agent knows what to look for." : ""}
        </p>
      </div>
    </section>
  );
}
