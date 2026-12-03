import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Workspace } from "@/components/research/Workspace";
import { ErrorState } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/research/api";
import type { RunEvent, Shortfall } from "@/lib/research/types";

export const Route = createFileRoute("/p/$id")({
  staticData: { title: "Project" },
  component: ProjectPage,
});

const LIVE = new Set(["mapping", "planning", "running"]);

function ProjectPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [shortfall, setShortfall] = useState<Shortfall | null>(null);
  const [events, setEvents] = useState<RunEvent[]>([]);

  const project = useQuery({
    queryKey: ["project", id],
    queryFn: () => api.project(id),
    // poll while the project is moving, and for a while after so the monitor's hits arrive
    refetchInterval: (q) =>
      q.state.data && !LIVE.has(q.state.data.status) && q.state.data.watch.status !== "checking"
        ? 10000
        : 2000,
  });

  const running = project.data?.run != null;
  const last = events.at(-1)?.seq ?? 0;
  const newEvents = useQuery({
    queryKey: ["events", id, last],
    queryFn: () => api.events(id, last),
    enabled: running,
    refetchInterval: project.data?.status === "running" ? 2000 : false,
  });
  useEffect(() => {
    const more = newEvents.data?.filter((e) => e.seq > last) ?? [];
    if (more.length) setEvents((prev) => [...prev, ...more]);
  }, [newEvents.data, last]);

  const approve = useMutation({
    mutationFn: () => api.approve(id),
    onSuccess: (r) => {
      if ("shortfall" in r) setShortfall(r.shortfall);
      else project.refetch();
    },
    onError: () => toast.error("Could not start the run"),
  });

  if (project.isError) {
    return (
      <div className="px-5 py-6 md:px-8">
        <ErrorState title="Could not load this project" onRetry={() => project.refetch()}>
          <p>The API did not answer. Check that it is running, or open the demo.</p>
        </ErrorState>
      </div>
    );
  }
  if (!project.data) {
    return (
      <div className="flex flex-col gap-3 px-5 py-6 md:px-8">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <Workspace
      project={project.data}
      events={events}
      approving={approve.isPending}
      shortfall={shortfall}
      onApprove={() => approve.mutate()}
      onCheckout={async () => {
        if (!shortfall) return;
        const { checkout_url } = await api.checkout(shortfall.suggested_pack, id);
        window.location.href = checkout_url;
      }}
      onAsk={async (q) => {
        const p = await api.create(q);
        navigate({ to: "/p/$id", params: { id: p.id } });
      }}
    />
  );
}
