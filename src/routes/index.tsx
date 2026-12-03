import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRightIcon, ArrowUpIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import GradientASCII from "@/components/reactbits/GradientASCII";
import { Mark } from "@/components/shell/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/research/api";
// Defines .ph-mono, the black surface and red signal the workspace uses.
import "@/components/research/research.css";

const EXAMPLES = [
  "Does LoRA rank change how well Qwen3-0.6B learns news-topic classification from 4,000 labelled examples?",
  "Is DPO more sample-efficient than SFT for a 0.5B model on short-answer QA?",
  "How many labelled examples does a small text classifier need before accuracy plateaus?",
];

const STEPS = ["Map the papers", "Price the plan", "Run on a GPU", "Findings with provenance"];

// The brand red at three depths, so the glow reads as one colour, not a rainbow.
const GLOW = ["#5c0a1a", "#ee2b47", "#ff6b80", "#ee2b47"];

export const Route = createFileRoute("/")({
  staticData: { title: "Ask" },
  component: Ask,
});

function Ask() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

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
    <div className="ph-mono dark relative isolate flex h-full min-h-dvh flex-col overflow-x-hidden overflow-y-auto bg-background text-foreground selection:bg-brand/40">
      <title>postharmonic · autonomous ML research</title>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <GradientASCII
          colors={GLOW}
          shape="horizon"
          cellSize={16}
          glyphOpacity={0.9}
          gradientOpacity={0.85}
          speed={0.6}
          clickEffect="none"
          // Four full-screen passes per frame: at the device's own ratio a 2x laptop pays 4x for glyphs that look the same.
          dpr={1}
          fontFamily='"JetBrains Mono Variable", ui-monospace, monospace'
        />
        {/* Keeps the headline and the top bar on near-black, whatever the glow does behind them. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, var(--page) 0%, color-mix(in oklch, var(--page) 60%, transparent) 30%, transparent 60%), radial-gradient(ellipse 50% 34% at 50% 40%, color-mix(in oklch, var(--page) 72%, transparent), transparent)",
          }}
        />
      </div>

      <header className="flex h-14 shrink-0 items-center justify-between px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2 font-semibold text-[15px] tracking-tight">
          <Mark className="size-6" />
          postharmonic
        </Link>
        <Link to="/demo" className={buttonVariants({ size: "sm" })}>
          Try the demo
          <ArrowRightIcon />
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-10">
        <div className="fade-in slide-in-from-bottom-3 flex w-full max-w-[720px] animate-in flex-col items-center duration-700 ease-out motion-reduce:animate-none">
          <h1 className="text-balance text-center font-semibold text-[clamp(2.125rem,6vw,3.75rem)] leading-[1.05] tracking-[-0.035em]">
            What do you want to find out?
          </h1>
          <p className="mt-4 max-w-[52ch] text-pretty text-center text-[15px] text-muted-foreground leading-relaxed md:text-[17px]">
            Ask a question about a model. postharmonic maps the papers, prices a plan, and runs the
            experiments on a GPU.
          </p>

          <form
            className="mt-9 w-full rounded-[20px] border border-input bg-card p-3 shadow-[0_24px_60px_-20px_oklch(0_0_0/0.8)] transition-colors focus-within:border-brand/60"
            onSubmit={(e) => {
              e.preventDefault();
              submit(q);
            }}
          >
            <textarea
              ref={box}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Does LoRA rank matter for my model?"
              aria-label="Your research question"
              rows={3}
              // biome-ignore lint/a11y/noAutofocus: the question box is the page's only task, so focus it on arrival
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(q);
                }
              }}
              className="block w-full resize-none bg-transparent px-2 py-1.5 text-base caret-brand outline-none placeholder:text-ink-3"
            />
            <div className="flex items-center justify-between gap-3 pl-2">
              <span className="text-muted-foreground text-xs">Mapping and planning are free.</span>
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

          <ul className="mt-4 flex w-full flex-col items-center gap-2">
            {EXAMPLES.map((x) => (
              <li key={x} className="max-w-full">
                <button
                  type="button"
                  onClick={() => {
                    setQ(x);
                    box.current?.focus();
                  }}
                  className="rounded-2xl border border-border bg-background/70 px-3.5 py-1.5 text-left text-muted-foreground text-xs backdrop-blur-sm transition-colors hover:border-input hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {x}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="shrink-0 px-4 pb-6">
        <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-foreground/80 text-xs">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              {i > 0 && <ArrowRightIcon aria-hidden="true" className="size-3 text-foreground/50" />}
              {step}
            </li>
          ))}
        </ol>
      </footer>
    </div>
  );
}
