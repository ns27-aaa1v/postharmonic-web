import { ArrowUpIcon, CheckIcon, LoaderIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Mark } from "@/components/shell/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Project, RunEvent, Shortfall, Source } from "@/lib/research/types";
import { type Attachment, AttachmentChips, Connectors } from "./Connectors";

const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;
/** "LoRA: Low-Rank Adaptation…" → "LoRA"; long titles keep their first three words. */
export const shortName = (s: Source) => (s.title.includes(":") ? s.title.split(":")[0] : s.title.split(" ").slice(0, 3).join(" "));

function You({ children }: { children: ReactNode }) {
  return (
    <div className="ph-msg ph-you">
      <div className="ph-bubble">{children}</div>
    </div>
  );
}

function Agent({ children, live, by }: { children: ReactNode; live?: boolean; by?: string }) {
  return (
    <div className="ph-msg ph-agent">
      <span className="ph-avatar" aria-hidden="true">{live ? <LoaderIcon className="ph-spin" /> : <Mark />}</span>
      <div className="ph-bubble">
        {children}
        {by && <span className="ph-by">{by}</span>}
      </div>
    </div>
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
  onOpenSource,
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
  // the chat carries milestones; the full log lives on the canvas
  const milestones = events.filter((e) => e.type === "metric" || e.type === "done");
  const stage = ["mapping", "planning", "planned", "running", "done"].indexOf(status);
  const busy = status === "mapping" || status === "planning" || status === "running";
  const tooShort = draft.trim().length > 0 && draft.trim().length < 10;
  const released = run && run.credits_charged != null ? run.credits_reserved - run.credits_charged : null;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [sources.length, status, events.length, watch.hits.length]);

  return (
    <section className="ph-chat" aria-label="Conversation">
      <div className="ph-thread" aria-live="polite">
        <You>
          {project.question}
          {files.length > 0 && <span className="ph-with">with {files.length} attached {files.length === 1 ? "file" : "files"}</span>}
        </You>

        <Agent live={status === "mapping"} by="Keenable Search">
          <p>{status === "mapping" ? "Searching the web and reading what comes back." : `I read ${sources.length} sources.`}</p>
          <div className="ph-chips">
            {sources.map((s) => (
              <Tooltip key={s.id}>
                <TooltipTrigger render={<button type="button" className="ph-chip" onClick={() => onOpenSource(s.id)} />}>
                  <b>{s.id}</b>
                  {shortName(s)}
                </TooltipTrigger>
                <TooltipContent>{s.title}</TooltipContent>
              </Tooltip>
            ))}
            {status === "mapping" && <span className="ph-chip ph-ghost">reading</span>}
          </div>
        </Agent>

        {stage >= 1 && (
          <Agent live={status === "planning"} by="Planner on Verda Inference">
            {status === "planning" && <p>Turning what is known into hypotheses and experiments.</p>}
            {plan && (
              <>
                <p>
                  Here is a plan: <b>{plan.hypotheses.length} hypotheses</b>, <b>{plan.experiments.length} experiments</b>, about <b>{estMin} GPU minutes</b>.
                </p>
                <dl className="ph-price">
                  <div><dt>Estimate</dt><dd>{plan.est_credits} credits</dd></div>
                  <div><dt>Price</dt><dd className="ph-hot">{eur(plan.est_credits)}</dd></div>
                  <div><dt>Hold</dt><dd>{plan.reserve_credits} credits</dd></div>
                </dl>
                {status === "planned" && !shortfall && (
                  <>
                    <Button size="lg" className="ph-approve" onClick={onApprove} disabled={approving}>
                      {approving ? "Starting the run…" : `Approve and run · ${eur(plan.est_credits)}`}
                    </Button>
                    {plan.reserve_credits > plan.est_credits && (
                      <p className="ph-approve-note">
                        Holds up to {plan.reserve_credits} credits while it runs; you pay for what it uses and the rest is released.
                      </p>
                    )}
                  </>
                )}
                {shortfall && (
                  <div className="ph-short">
                    <p>You need {shortfall.shortfall} more credits: {shortfall.available} available, {shortfall.required} needed.</p>
                    <Button size="lg" className="ph-approve" onClick={onCheckout}>Buy credits with CREEM</Button>
                  </div>
                )}
                <Button variant="link" className="ph-link" onClick={() => onShow("plan")}>See the plan</Button>
              </>
            )}
          </Agent>
        )}

        {run && (
          <You>
            <CheckIcon className="ph-inline" /> Approved. Up to {run.credits_reserved} credits held until the run ends.
          </You>
        )}

        {run && (
          <Agent live={status === "running"} by="Claude Code · Boat VM · Verda H100">
            <p>
              {done ? "Ran" : "Running"} {run.experiments.length} experiments on an H100 · <b>{gpuMin} GPU min</b>
              {done ? "" : " so far"}
            </p>
            {milestones.length > 0 && (
              <ul className="ph-milestones">
                {milestones.map((e) => (
                  <li key={e.seq} className={`ph-l-${e.type}`}>
                    <CheckIcon />
                    {e.message}
                  </li>
                ))}
              </ul>
            )}
            {!done && <Button variant="link" className="ph-link" onClick={() => onShow("run")}>Watch the run</Button>}
          </Agent>
        )}

        {findings && run && (
          <Agent by="Credits via CREEM">
            <p>Done. Here is what the experiments say:</p>
            <ul className="ph-verdict-list">
              {findings.hypotheses.map((h) => (
                <li key={h.id}>
                  <Badge className={`ph-verdict ph-v-${h.verdict}`}>{h.verdict}</Badge>
                  <span>{plan?.hypotheses.find((x) => x.id === h.id)?.text ?? h.id}</span>
                </li>
              ))}
            </ul>
            {released != null && (
              <p className="ph-ledger">
                Charged <b>{run.credits_charged} credits ({eur(run.credits_charged ?? 0)})</b> for {gpuMin} GPU minutes · <b>{released} released</b>
              </p>
            )}
            <Button variant="link" className="ph-link" onClick={() => onShow("findings")}>Open the findings</Button>
          </Agent>
        )}

        {watch.status !== "off" && (
          <Agent live={watch.status === "checking"} by="Keenable Monitor">
            <p>{watch.status === "checking" ? "Setting up a monitor on your topic." : `Watching your topic. ${watch.hits.length} new ${watch.hits.length === 1 ? "paper" : "papers"} since the run.`}</p>
            {watch.hits.length > 0 && <Button variant="link" className="ph-link" onClick={() => onShow("watch")}>See what is new</Button>}
          </Agent>
        )}

        {project.failure && (
          <Agent>
            <p className="ph-fail">
              {project.failure.service} failed while {project.failure.stage}: {project.failure.message}
            </p>
          </Agent>
        )}
        <div ref={end} />
      </div>

      <AttachmentChips files={files} onRemove={(i) => setFiles(files.filter((_, k) => k !== i))} />
      <form
        className="ph-composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && draft.trim().length >= 10) onAsk(draft.trim());
        }}
      >
        <Connectors demo={demo} files={files} onFiles={setFiles} />
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={busy ? "You can ask a new question when this run ends" : "Ask a follow-up or a new question"}
          aria-label="Research question"
          aria-describedby="ph-hint"
          disabled={busy}
          rows={2}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button type="submit" size="icon-lg" aria-label="Ask" disabled={busy || draft.trim().length < 10}><ArrowUpIcon /></Button>
      </form>
      <p id="ph-hint" className="ph-hint">{tooShort ? "Add a few more words so the agent knows what to look for." : " "}</p>
    </section>
  );
}
