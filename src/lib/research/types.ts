/** Mirrors api/app/schemas.py in the postharmonic repo (the web contract). */
export type ProjectStatus = "mapping" | "planning" | "planned" | "running" | "done" | "failed";
export type Verdict = "supported" | "refuted" | "inconclusive";

export interface Source {
  id: string;
  url: string;
  title: string;
  published_at?: string | null;
  claim: string;
  method: string;
  key_numbers: string;
  quote: string;
  read_depth: "full" | "abstract";
  quote_verified: boolean;
  relevance?: number | null;
  chars: number;
}

export interface PlannedExperiment {
  id: string;
  hypothesis_id: string;
  title: string;
  measures: string;
  est_gpu_minutes: number;
}

export interface Plan {
  intent: string;
  hypotheses: { id: string; text: string }[];
  experiments: PlannedExperiment[];
  est_credits: number;
  reserve_credits: number;
  limits: { gpu_budget_seconds: number };
}

export interface Metric {
  name: string;
  value: number;
  baseline?: number | null;
}

export interface Run {
  status: "starting" | "running" | "done" | "failed";
  started_at: string;
  ended_at?: string | null;
  last_event_at?: string | null;
  stalled: boolean;
  gpu_seconds: number;
  gpu_budget_seconds: number;
  credits_reserved: number;
  credits_charged?: number | null;
  experiments: { id: string; status: "pending" | "running" | "done" | "failed"; gpu_seconds: number; metrics: Metric[] }[];
}

export interface Job {
  job_id: string;
  experiment_id: string;
  kind: "cpu" | "gpu";
  command: string;
  exit_code: number;
  gpu_seconds: number;
}

export interface Findings {
  hypotheses: { id: string; verdict: Verdict; evidence: string }[];
  experiments: { id: string; metrics: Metric[] }[];
  report_md: string;
  next_directions: string[];
  provenance?: { jobs: Job[] } | null;
  media?: Media[];
}

export interface Media {
  experiment_id: string;
  name: string;
  /** Same-origin /api path to an mp4 with range support. */
  url: string;
  sha256: string;
  bytes: number;
  job_id: string | null;
}

export interface ProjectSummary {
  id: string;
  question: string;
  status: ProjectStatus;
  created_at: string;
}

export interface LedgerEntry {
  id: number;
  ts: string;
  /** Credits arrive unsigned; the kind gives the sign (grant adds, charge subtracts, hold/release move). */
  kind: "grant" | "hold" | "release" | "charge";
  credits: number;
  project_id?: string | null;
  creem_ref?: string | null;
}

export interface Pack {
  id: string;
  credits: number;
  price_cents: number;
}

export interface Credits {
  balance: number;
  held: number;
  available: number;
  ledger: LedgerEntry[];
  packs: Pack[];
}

export interface Listing {
  id: string;
  project_id: string;
  question: string;
  experiment_id: string;
  title: string;
  summary: string;
  price_cents: number;
  currency: string;
  size: number;
  sha256: string;
  metrics: Metric[];
  created_at: string;
}

export interface License {
  license: string;
  listing_id: string;
  /** "paid" once CREEM's webhook lands; download_url is set only then. */
  status: string;
  download_url?: string | null;
}

export interface WatchHit {
  id: string;
  url: string;
  title: string;
  published_at?: string | null;
  relevance_note: string;
  found_by: "monitor" | "search";
}

export interface Project {
  id: string;
  question: string;
  status: ProjectStatus;
  created_at: string;
  failure?: { stage: string; service: string; message: string } | null;
  parent_id?: string | null;
  origin_hit_id?: string | null;
  sources: Source[];
  plan?: Plan | null;
  run?: Run | null;
  findings?: Findings | null;
  watch: { status: "off" | "active" | "checking"; hits: WatchHit[] };
}

export interface RunEvent {
  seq: number;
  ts: string;
  source: "agent" | "run";
  type: string;
  message: string;
  experiment_id?: string | null;
  status?: string | null;
  name?: string | null;
  value?: number | null;
  gpu_seconds?: number | null;
}

export interface Shortfall {
  required: number;
  available: number;
  shortfall: number;
  suggested_pack: string;
}
