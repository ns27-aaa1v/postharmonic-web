import type { Project, RunEvent, Source } from "./types";

/**
 * A scripted project for demos and for building without the API. Time is compressed:
 * mapping takes about 12 seconds and the run about 45. The sources are real papers,
 * described only in general terms; the run's numbers are made up and the page says so.
 */
const Q = "Does LoRA rank change how well Qwen3-0.6B learns news-topic classification from 4,000 labelled examples?";

const SRC: Omit<Source, "chars">[] = [
  { id: "S1", url: "https://arxiv.org/abs/2106.09685", title: "LoRA: Low-Rank Adaptation of Large Language Models", claim: "Training small low-rank update matrices can match full fine-tuning on many tasks.", method: "Freeze the base weights; learn rank-r adapters in attention layers.", key_numbers: "Very low ranks are often enough", quote: "", read_depth: "full", quote_verified: true, relevance: 10 },
  { id: "S2", url: "https://arxiv.org/abs/2305.14314", title: "QLoRA: Efficient Finetuning of Quantized LLMs", claim: "LoRA on a 4-bit quantised base keeps most of full-precision quality.", method: "4-bit NormalFloat base, paged optimisers, LoRA on all linear layers.", key_numbers: "Adapters on every layer matter more than rank", quote: "", read_depth: "full", quote_verified: true, relevance: 9 },
  { id: "S3", url: "https://arxiv.org/abs/2405.09673", title: "LoRA Learns Less and Forgets Less", claim: "LoRA underperforms full fine-tuning on harder domains but forgets less.", method: "Compare LoRA and full fine-tuning across ranks on code and maths.", key_numbers: "Higher ranks narrow the gap", quote: "", read_depth: "full", quote_verified: true, relevance: 9 },
  { id: "S4", url: "https://arxiv.org/abs/2312.03732", title: "A Rank Stabilization Scaling Factor for Fine-Tuning with LoRA", claim: "With standard scaling, larger ranks stop helping; rescaling fixes it.", method: "Change the adapter scale from alpha/r to alpha/sqrt(r).", key_numbers: "Rank effects depend on scaling", quote: "", read_depth: "full", quote_verified: true, relevance: 8 },
  { id: "S5", url: "https://arxiv.org/abs/2012.13255", title: "Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning", claim: "Fine-tuning works in a low-dimensional subspace.", method: "Measure the intrinsic dimension of fine-tuning objectives.", key_numbers: "Larger models need fewer dimensions", quote: "", read_depth: "full", quote_verified: true, relevance: 7 },
  { id: "S6", url: "https://arxiv.org/abs/2303.10512", title: "AdaLoRA: Adaptive Budget Allocation for Parameter-Efficient Fine-Tuning", claim: "Allocating rank unevenly across layers beats a fixed rank.", method: "Prune singular values of the adapters during training.", key_numbers: "Rank budget is better spent unevenly", quote: "", read_depth: "abstract", quote_verified: false, relevance: 7 },
  { id: "S7", url: "https://arxiv.org/abs/2402.09353", title: "DoRA: Weight-Decomposed Low-Rank Adaptation", claim: "Splitting weights into magnitude and direction improves LoRA.", method: "Learn magnitude separately; LoRA on the direction.", key_numbers: "Gains hold at low ranks", quote: "", read_depth: "full", quote_verified: true, relevance: 6 },
  { id: "S8", url: "https://arxiv.org/abs/1509.01626", title: "Character-level Convolutional Networks for Text Classification", claim: "Introduces the AG News benchmark used in the plan.", method: "Four news topics, 120,000 training and 7,600 test rows.", key_numbers: "4 classes", quote: "", read_depth: "abstract", quote_verified: false, relevance: 5 },
];

const EXP = [
  { id: "E1", hypothesis_id: "H1", title: "Base model, no tuning", measures: "accuracy on 500 held-out rows", est_gpu_minutes: 1 },
  { id: "E2", hypothesis_id: "H1", title: "LoRA rank 8", measures: "accuracy on 500 held-out rows", est_gpu_minutes: 3 },
  { id: "E3", hypothesis_id: "H2", title: "LoRA rank 8, second seed", measures: "seed variance", est_gpu_minutes: 3 },
  { id: "E4", hypothesis_id: "H2", title: "LoRA rank 64", measures: "accuracy on 500 held-out rows", est_gpu_minutes: 4 },
];
const ACC: Record<string, number> = { E1: 0.712, E2: 0.894, E3: 0.887, E4: 0.898 };
const RUN_GPU: Record<string, number> = { E1: 40, E2: 150, E3: 148, E4: 196 }; // seconds actually used
const RUN_SECONDS = 46; // compressed wall time for the whole run
const EXP_WINDOWS: Record<string, [number, number]> = { E1: [3, 9], E2: [9, 20], E3: [20, 31], E4: [31, 43] };

const LOG: [number, string, string][] = [
  [0.5, "step", "Booting the Boat VM and reading plan.json"],
  [1.5, "step", "Copying the eval and LoRA templates into /work/exp"],
  [3, "experiment", "E1 started on the H100: base model eval"],
  [6, "heartbeat", "E1 · 30 s on the GPU"],
  [9, "metric", "E1 accuracy 0.712"],
  [9.5, "experiment", "E2 started: LoRA rank 8, 2 epochs"],
  [14, "heartbeat", "E2 · 90 s on the GPU · loss 0.41"],
  [20, "metric", "E2 accuracy 0.894"],
  [20.5, "experiment", "E3 started: rank 8, seed 2"],
  [26, "heartbeat", "E3 · 90 s on the GPU · loss 0.43"],
  [31, "metric", "E3 accuracy 0.887"],
  [31.5, "experiment", "E4 started: LoRA rank 64"],
  [37, "heartbeat", "E4 · 120 s on the GPU · loss 0.39"],
  [43, "metric", "E4 accuracy 0.898"],
  [44, "step", "Writing results.json and report.md"],
  [45.5, "done", "All checks passed. Stopping the VM."],
];

const iso = (ms: number) => new Date(ms).toISOString();

/** The demo project as it stands `ms` after it was asked, and `runMs` after approval (or null). */
export function demoProject(start: number, now: number, approvedAt: number | null): { project: Project; events: RunEvent[] } {
  const t = (now - start) / 1000;
  const sourcesIn = Math.max(0, Math.min(8, Math.floor((t - 2) / 1.2)));
  const project: Project = {
    id: "demo",
    question: Q,
    status: t < 12 ? "mapping" : t < 15 ? "planning" : "planned",
    created_at: iso(start),
    sources: SRC.slice(0, sourcesIn).map((s) => ({ ...s, chars: s.read_depth === "full" ? 48000 : 1800 })),
    watch: { status: "off", hits: [] },
  };
  if (t >= 15) {
    project.plan = {
      intent: "Measure accuracy on held-out AG News rows for the base model and two LoRA ranks.",
      hypotheses: [
        { id: "H1", text: "Rank 8 LoRA beats the untuned base model" },
        { id: "H2", text: "Rank 64 beats rank 8 by more than seed noise" },
      ],
      experiments: EXP,
      est_credits: 32,
      reserve_credits: 39,
      limits: { gpu_budget_seconds: 870 },
    };
  }
  const events: RunEvent[] = [];
  if (approvedAt === null || !project.plan) return { project, events };

  const r = (now - approvedAt) / 1000;
  project.status = r < RUN_SECONDS ? "running" : "done";
  const exps = EXP.map((e) => {
    const [a, b] = EXP_WINDOWS[e.id];
    const k = Math.max(0, Math.min(1, (r - a) / (b - a)));
    const status = k <= 0 ? "pending" : k < 1 ? "running" : "done";
    return {
      id: e.id,
      status: status as "pending" | "running" | "done",
      gpu_seconds: Math.round(RUN_GPU[e.id] * k),
      metrics: k >= 1 ? [{ name: "accuracy", value: ACC[e.id], baseline: e.id === "E1" ? null : ACC.E1 }] : [],
    };
  });
  const gpu = exps.reduce((n, e) => n + e.gpu_seconds, 0);
  project.run = {
    status: r < 1 ? "starting" : r < RUN_SECONDS ? "running" : "done",
    started_at: iso(approvedAt),
    ended_at: r >= RUN_SECONDS ? iso(approvedAt + RUN_SECONDS * 1000) : null,
    stalled: false,
    gpu_seconds: gpu,
    gpu_budget_seconds: 870,
    credits_reserved: 39,
    credits_charged: r >= RUN_SECONDS ? 10 + 2 * Math.ceil(gpu / 60) : null,
    experiments: exps,
  };
  LOG.forEach(([at, type, message], i) => {
    if (r >= at) events.push({ seq: i + 1, ts: iso(approvedAt + at * 1000), source: type === "heartbeat" || type === "metric" ? "run" : "agent", type, message });
  });
  if (r >= RUN_SECONDS) {
    project.findings = {
      hypotheses: [
        { id: "H1", verdict: "supported", evidence: "Rank 8 reached 0.894 against the base model's 0.712, on two seeds (0.894 and 0.887). [S1] [S3]" },
        { id: "H2", verdict: "inconclusive", evidence: "Rank 64 reached 0.898, within the 0.007 spread between rank 8 seeds. [S4]" },
      ],
      experiments: EXP.map((e) => ({ id: e.id, metrics: [{ name: "accuracy", value: ACC[e.id], baseline: e.id === "E1" ? null : ACC.E1 }] })),
      report_md: "Fine-tuning with LoRA at rank 8 lifts held-out accuracy from 0.712 to about 0.89. Going to rank 64 adds 0.004, which is inside seed noise, so the extra rank is not worth it here.",
      next_directions: ["Try rank 2 and 4 to find where the gain starts", "Repeat with rsLoRA scaling [S4]", "Test on a harder dataset where S3 says ranks matter more"],
      provenance: {
        jobs: EXP.map((e, i) => ({ job_id: `J${i + 1}`, experiment_id: e.id, kind: "gpu" as const, command: e.id === "E1" ? "python eval.py --base" : `python train.py --rank ${e.id === "E4" ? 64 : 8}${e.id === "E3" ? " --seed 2" : ""}`, exit_code: 0, gpu_seconds: RUN_GPU[e.id] })),
      },
    };
    project.watch = r < RUN_SECONDS + 6
      ? { status: "checking", hits: [] }
      : {
          status: "active",
          hits: [
            { id: "W1", url: "https://arxiv.org/", title: "A new preprint on adapter rank for sub-1B models", relevance_note: "Same model size as your run; reports a smaller gain from rank 64.", found_by: "monitor" },
            { id: "W2", url: "https://arxiv.org/", title: "A benchmark of PEFT methods on topic classification", relevance_note: "Uses AG News; a direct comparison point for E2.", found_by: "search" },
          ],
        };
  }
  return { project, events };
}
