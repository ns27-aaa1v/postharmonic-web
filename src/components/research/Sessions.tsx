import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/research/api";
import type { ProjectSummary } from "@/lib/research/types";

const DOT: Record<ProjectSummary["status"], string> = {
  mapping: "bg-brand animate-pulse motion-reduce:animate-none",
  planning: "bg-brand animate-pulse motion-reduce:animate-none",
  planned: "bg-orange",
  running: "bg-brand animate-pulse motion-reduce:animate-none",
  done: "bg-green",
  failed: "bg-red",
};

const rowCls =
  "flex min-w-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

/** Every project, newest first, so any run is one click away. */
export function Sessions({
  open,
  onOpenChange,
  currentId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentId?: string;
}) {
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: api.projects,
    refetchInterval: 5_000,
    enabled: open,
  });
  const sorted = [...(projects.data ?? [])].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ph-mono dark max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Workspaces</DialogTitle>
        </DialogHeader>
        <Link to="/" onClick={close} className={`${rowCls} border border-border font-medium`}>
          <PlusIcon className="size-4 text-brand-ink" />
          New research
        </Link>
        <div className="flex min-w-0 flex-col gap-px">
          {projects.isPending &&
            ["a", "b", "c"].map((k) => <Skeleton key={k} className="mx-3 my-2 h-4" />)}
          {projects.isError && (
            <span className="px-3 text-sm text-muted-foreground">Could not load projects</span>
          )}
          {projects.data?.length === 0 && (
            <span className="px-3 text-sm text-muted-foreground">No projects yet</span>
          )}
          {sorted.map((p) => (
            <Link
              key={p.id}
              to="/p/$id"
              params={{ id: p.id }}
              title={p.question}
              onClick={close}
              aria-current={p.id === currentId ? "page" : undefined}
              className={`${rowCls} ${p.id === currentId ? "bg-brand-tint text-brand-ink" : "text-foreground"}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${DOT[p.status]}`}
              />
              <span className="sr-only">{p.status}</span>
              <span className="truncate">{p.question}</span>
            </Link>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
