import { ArrowUpIcon, CheckIcon, LoaderIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Project, RunEvent, Shortfall } from "@/lib/research/types";

const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;

function Msg({ who, children, live }: { who: "you" | "agent"; children: ReactNode; live?: boolean }) {
  return (
    <div className={`ph-msg ph-${who}`}>
      <span className="ph-who">{who === "you" ? "You" : "postharmonic"}{live && <LoaderIcon className="ph-spin" />}</span>
      <div className="ph-bubble">{children}</div>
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
}: {
  project: Project;
  events: RunEvent[];
  onApprove: () => void;
  approving: boolean;
  shortfall: Shortfall | null;
  onCheckout: () => void;
  onAsk: (q: string) => void;
  onShow: (tab: string) => void;
}) {
  const end = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const { status, sources, plan, run, findings, watch } = project;
  const gpuMin = run ? (run.gpu_seconds / 60).toFixed(1) : "0";
  const agentLines = events.filter((e) => e.source === "agent" || e.type === "metric").slice(-6);
  const stage = ["mapping", "planning", "planned", "running", "done"].indexOf(status);

  // keep the newest message in view
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [sources.length, status, events.length, watch.hits.length]);

  return (
    <section className="ph-chat" aria-label="Conversation">
      <div className="ph-thread">
        <Msg who="you">{project.question}</Msg>

        <Msg who="agent" live={status === "mapping"}>
          {status === "mapping" ? "Searching the web with Keenable and reading what comes back." : `I read ${sources.length} sources.`}
          <div className="ph-chips">
            {sources.map((s) => (
              <Tooltip key={s.id}>
                <TooltipTrigger render={<button type="button" className="ph-chip" onClick={() => onShow("map")} />}>{s.id}</TooltipTrigger>
                <TooltipContent>{s.title}</TooltipContent>
              </Tooltip>
            ))}
            {status === "mapping" && <span className="ph-chip ph-ghost">reading…</span>}
          </div>
        </Msg>

        {stage >= 1 && (
          <Msg who="agent" live={status === "planning"}>
            {status === "planning" ? "Turning what is known into hypotheses and experiments." : null}
            {plan && (
              <>
                <p>
                  Here is a plan: <b>{plan.hypotheses.length} hypotheses</b>, <b>{plan.experiments.length} experiments</b>, about{" "}
                  <b>{plan.experiments.reduce((n, e) => n + e.est_gpu_minutes, 0)} GPU minutes</b>.
                </p>
                <div className="ph-price">
                  <div><span>Estimate</span><b>{plan.est_credits} credits</b></div>
                  <div><span>You pay about</span><b className="ph-hot">{eur(plan.est_credits)}</b></div>
                  <div><span>Held until it ends</span><b>{plan.reserve_credits}</b></div>
                </div>
                {status === "planned" && !shortfall && (
                  <Button size="lg" className="ph-approve" onClick={onApprove} disabled={approving}>
                    {approving ? "Starting…" : "Approve and run"}
                  </Button>
                )}
                {shortfall && (
                  <div className="ph-short">
                    <p>You need {shortfall.shortfall} more credits ({shortfall.available} available, {shortfall.required} needed).</p>
                    <Button size="lg" className="ph-approve" onClick={onCheckout}>Buy credits with CREEM</Button>
                  </div>
                )}
                <Button variant="link" className="ph-link" onClick={() => onShow("plan")}>See the plan →</Button>
              </>
            )}
          </Msg>
        )}

        {run && <Msg who="you"><CheckIcon className="ph-inline" /> Approved · {run.credits_reserved} credits held</Msg>}

        {run && (
          <Msg who="agent" live={status === "running"}>
            <p>
              Running on an H100 in a Boat VM · <b>{gpuMin} GPU min</b> so far
            </p>
            <ol className="ph-log">
              {agentLines.map((e) => (
                <li key={e.seq} className={`ph-l-${e.type}`}>{e.message}</li>
              ))}
            </ol>
            <Button variant="link" className="ph-link" onClick={() => onShow("run")}>Watch the run →</Button>
          </Msg>
        )}

        {findings && run && (
          <Msg who="agent">
            <p>
              Done in <b>{gpuMin} GPU minutes</b>.{" "}
              {findings.hypotheses.map((h) => (
                <Badge key={h.id} className={`ph-verdict ph-v-${h.verdict}`}>{h.id} {h.verdict}</Badge>
              ))}
            </p>
            <p className="ph-dim">
              Charged {run.credits_charged} credits ({eur(run.credits_charged ?? 0)}), {run.credits_reserved - (run.credits_charged ?? 0)} released.
            </p>
            <Button variant="link" className="ph-link" onClick={() => onShow("findings")}>Open the findings →</Button>
          </Msg>
        )}

        {watch.status !== "off" && (
          <Msg who="agent" live={watch.status === "checking"}>
            {watch.status === "checking" ? "Setting up a Keenable Monitor on your topic." : `Watching your topic. ${watch.hits.length} new papers so far.`}
            {watch.hits.length > 0 && <Button variant="link" className="ph-link" onClick={() => onShow("watch")}>See what is new →</Button>}
          </Msg>
        )}

        {project.failure && (
          <Msg who="agent">
            <p className="ph-fail">{project.failure.service} failed while {project.failure.stage}: {project.failure.message}</p>
          </Msg>
        )}
        <div ref={end} />
      </div>

      <form
        className="ph-composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim().length >= 10) onAsk(draft.trim());
        }}
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask a new research question…"
          rows={2}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button type="submit" size="icon-lg" aria-label="Ask" disabled={draft.trim().length < 10}><ArrowUpIcon /></Button>
      </form>
    </section>
  );
}
