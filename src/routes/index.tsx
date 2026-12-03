import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Sessions } from "@/components/research/Sessions";
import { Mark } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/research/api";
import "@/components/research/research.css";

const EXAMPLES = [
  "Does LoRA rank change how well Qwen3-0.6B learns news-topic classification from 4,000 labelled examples?",
  "Is DPO more sample-efficient than SFT for a 0.5B model on short-answer QA?",
  "How many labelled examples does a small text classifier need before accuracy plateaus?",
];

const LINK = "underline-offset-4 hover:text-foreground hover:underline";

export const Route = createFileRoute("/")({
  staticData: { title: "Ask" },
  component: Ask,
});

function Ask() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessions, setSessions] = useState(false);

  const submit = async (question: string) => {
    if (question.trim().length < 10) return;
    setBusy(true);
    try {
      const p = await api.create(question.trim());
      navigate({ to: "/p/$id", params: { id: p.id } });
    } catch {
      toast.error("The API is not reachable", {
        description: "Opening the scripted demo instead.",
      });
      navigate({ to: "/demo" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ph-mono dark flex h-full min-h-dvh flex-col items-center justify-center bg-background px-4 text-foreground">
      <div className="flex w-full max-w-[640px] flex-col gap-6">
        <span className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Mark className="size-5 text-brand-ink" />
          postharmonic
        </span>

        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">Autonomous ML research</p>
          <h1 className="text-3xl font-semibold tracking-tight">What do you want to find out?</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Ask a question about a model. postharmonic reads what is known, prices a plan of GPU
            experiments, runs them on an H100 and gives you a verdict. Mapping and planning are
            free.
          </p>
        </div>

        <form
          className="rounded-2xl border border-border bg-card p-2 transition-colors focus-within:border-brand/50"
          onSubmit={(e) => {
            e.preventDefault();
            submit(q);
          }}
        >
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Does LoRA rank matter for my model?"
            rows={3}
            // biome-ignore lint/a11y/noAutofocus: the question box is the page's only task, so focus it on arrival
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(q);
              }
            }}
            className="block w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="icon"
              aria-label="Ask"
              disabled={busy || q.trim().length < 10}
            >
              <ArrowUpIcon />
            </Button>
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => setQ(x)}
              className="rounded-full border border-border px-3 py-1 text-left text-xs text-muted-foreground hover:bg-muted"
            >
              {x}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <button type="button" onClick={() => setSessions(true)} className={LINK}>
            Past research
          </button>
          <Link to="/market" className={LINK}>
            Trained models for sale
          </Link>
          <button type="button" onClick={() => navigate({ to: "/demo" })} className={LINK}>
            Watch a full run in the demo →
          </button>
        </div>
      </div>
      <Sessions open={sessions} onOpenChange={setSessions} />
    </div>
  );
}
