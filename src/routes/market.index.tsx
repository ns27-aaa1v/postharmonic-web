import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PackageIcon } from "lucide-react";
import { day, MarketPage, Metrics, price, size } from "@/components/research/market/parts";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/research/api";

export const Route = createFileRoute("/market/")({
  staticData: { title: "Models" },
  component: Market,
});

function Market() {
  const q = useQuery({ queryKey: ["market"], queryFn: api.market });

  return (
    <MarketPage>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-semibold text-xl tracking-tight">Trained models</h1>
          <p className="text-[13px] text-ink-2">
            Each model came out of a research run, with the metrics it measured.
          </p>
        </div>
        <Button variant="outline" render={<Link to="/" />}>
          New research
        </Button>
      </div>

      {q.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState title="Could not load the models" onRetry={() => q.refetch()}>
          <p>{q.error.message}</p>
        </ErrorState>
      ) : q.data.length === 0 ? (
        <Empty className="border border-line border-dashed">
          <EmptyHeader>
            <PackageIcon className="size-5 text-ink-3" />
            <EmptyTitle>No models for sale yet</EmptyTitle>
            <EmptyDescription>
              Models appear here when a finished research run is listed. Run an experiment, then
              list the model it trained from the findings.
            </EmptyDescription>
          </EmptyHeader>
          <Button render={<Link to="/" />}>Start new research</Button>
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {q.data.map((l) => (
            <li key={l.id}>
              <Link
                to="/market/$id"
                params={{ id: l.id }}
                className="flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-hover"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-medium text-[15px] leading-snug">{l.title}</h2>
                  <span className="shrink-0 font-mono font-semibold text-sm">{price(l)}</span>
                </div>
                <p className="line-clamp-2 text-[12.5px] text-ink-2">{l.question}</p>
                <Metrics metrics={l.metrics} max={3} />
                <p className="mt-auto font-mono text-[11px] text-ink-3">
                  {size(l.size)} · {day(l.created_at)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </MarketPage>
  );
}
