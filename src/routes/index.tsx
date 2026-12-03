import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowUpIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/research/api";
import "@/components/research/research.css";

const EXAMPLES = [
  "Does LoRA rank change how well Qwen3-0.6B learns news-topic classification from 4,000 labelled examples?",
  "Is DPO more sample-efficient than SFT for a 0.5B model on short-answer QA?",
  "How many labelled examples does a small text classifier need before accuracy plateaus?",
];

export const Route = createFileRoute("/")({
  staticData: { title: "Ask" },
  component: Ask,
});

function Ask() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (question: string) => {
    if (question.trim().length < 10) return;
    setBusy(true);
    try {
      const p = await api.create(question.trim());
      navigate({ to: "/p/$id", params: { id: p.id } });
    } catch {
      toast.error("The API is not reachable", { description: "Opening the scripted demo instead." });
      navigate({ to: "/demo" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ph-ws ph-ask">
      <div className="ph-glow" aria-hidden="true" />
      <div className="ph-ask-inner">
        <p className="ph-who">Autonomous ML research</p>
        <h1>What do you want to find out?</h1>
        <p className="ph-dim">
          Ask a question about a model. postharmonic reads what is known, prices a plan of GPU experiments, runs them on an H100 and gives you a verdict. Mapping and planning are free.
        </p>
        <form className="ph-composer ph-big" onSubmit={(e) => { e.preventDefault(); submit(q); }}>
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Does LoRA rank matter for my model?"
            rows={3}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(q);
              }
            }}
          />
          <button type="submit" aria-label="Ask" disabled={busy || q.trim().length < 10}><ArrowUpIcon /></button>
        </form>
        <div className="ph-examples">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className="ph-chip" onClick={() => setQ(x)}>{x}</button>
          ))}
        </div>
        <button type="button" className="ph-link" onClick={() => navigate({ to: "/demo" })}>Or watch a full run in the demo →</button>
      </div>
    </div>
  );
}
