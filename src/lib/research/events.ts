import type { Run, RunEvent } from "./types";

/** A tool call as one readable line: `Bash {"command": "ls"}` → "Bash · ls". */
export function eventLine(e: RunEvent): string {
  if (e.type !== "tool") return e.message;
  // the API sends the tool either in front of the JSON or in `name` with a bare JSON message
  const m = /^(\w+)\s+(\{.*\})$/s.exec(e.message);
  const name = m?.[1] ?? e.name;
  try {
    const args = JSON.parse(m?.[2] ?? e.message);
    const what = args.command ?? args.file_path ?? args.url ?? args.query ?? args.pattern;
    if (typeof what === "string") return name ? `${name} · ${what}` : what;
  } catch {
    // not JSON: the message is already readable
  }
  return e.message;
}

/** What the conversation shows for a run, in order. */
export type Beat =
  | { kind: "work"; key: string; events: RunEvent[] }
  | { kind: "experiment"; key: string; id: string; events: RunEvent[] }
  | { kind: "note"; key: string; event: RunEvent };

const NOTES = new Set(["error", "deviation", "failed"]);

/**
 * Splits a run's events into the few a reader needs and the work behind them.
 * Each experiment gets one beat, placed where it starts, that collects its own events
 * (heartbeats, job lines, metrics); errors and deviations stand alone; everything else
 * (narration, tool calls, step logs) collects into the "work" beat for that stretch.
 */
export function beats(events: RunEvent[], run: Run): Beat[] {
  const ids = new Set(run.experiments.map((x) => x.id));
  const byExp = new Map<string, RunEvent[]>();
  const reported = new Set<string>();
  const out: Beat[] = [];
  for (const e of events) {
    if (NOTES.has(e.type)) {
      out.push({ kind: "note", key: `n${e.seq}`, event: e });
      continue;
    }
    // the demo script names the experiment only in the message ("E2 started: …")
    const exp = e.experiment_id ?? e.message.split(/[^A-Za-z0-9]+/).find((w) => ids.has(w));
    const direct = e.experiment_id != null || e.type === "experiment" || e.type === "metric";
    // narration that only mentions an experiment ("the plan has E1 and E2", "copying E1's
    // data for E2") must not open its line early, nor land in it once it has reported
    let own = exp && (direct || !reported.has(exp)) ? byExp.get(exp) : undefined;
    if (exp && !own && direct) {
      own = [];
      byExp.set(exp, own);
      out.push({ kind: "experiment", key: exp, id: exp, events: own });
    }
    if (exp && own) {
      own.push(e);
      if (e.type === "metric" || e.status === "done" || e.status === "failed") reported.add(exp);
      continue;
    }
    const last = out.at(-1);
    if (last?.kind === "work") last.events.push(e);
    else out.push({ kind: "work", key: `w${e.seq}`, events: [e] });
  }
  // events can lag the project poll, or be missing after a reload
  for (const x of run.experiments) {
    if (x.status !== "pending" && !byExp.has(x.id))
      out.push({ kind: "experiment", key: x.id, id: x.id, events: [] });
  }
  return out;
}
