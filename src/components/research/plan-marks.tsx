import StatusMark, { type StatusMarkStatus } from "@/components/reactbits/StatusMark";
import type { Project, Verdict } from "@/lib/research/types";

const VERDICT_MARK: Record<Verdict, StatusMarkStatus> = {
  supported: "done",
  refuted: "failed",
  inconclusive: "cancelled",
};

/** Where each plan point stands: an experiment by its run status, a hypothesis by its verdict. */
export function planMarks(project: Project) {
  const exp = (id: string): StatusMarkStatus => {
    const s = project.run?.experiments?.find((e) => e.id === id)?.status ?? "pending";
    // The API can leave an experiment "running" after its run has ended.
    return s === "running" && project.run?.status === "done" ? "done" : s;
  };
  const hyp = (id: string): StatusMarkStatus => {
    const verdict = project.findings?.hypotheses.find((h) => h.id === id)?.verdict;
    if (verdict) return VERDICT_MARK[verdict];
    const own = project.plan?.experiments.filter((x) => x.hypothesis_id === id) ?? [];
    return own.some((x) => exp(x.id) === "running" || exp(x.id) === "done") ? "running" : "pending";
  };
  return { exp, hyp };
}

/** Strike is off: a struck-through "done" reads as cancelled. */
export function PointMark({ status }: { status: StatusMarkStatus }) {
  return (
    <span className="inline-flex shrink-0 items-center">
      <StatusMark
        status={status}
        size={16}
        strike={false}
        color="var(--muted-foreground)"
        doneColor="var(--green)"
        errorColor="var(--red)"
      />
    </span>
  );
}
