import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadIcon } from "lucide-react";
import { day, MarketPage, Metrics, price, size } from "@/components/research/market/parts";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/research/api";

export const Route = createFileRoute("/market/$id")({
  staticData: { title: "Model" },
  validateSearch: (s: Record<string, unknown>): { license?: string } => ({
    license: typeof s.license === "string" && s.license ? s.license : undefined,
  }),
  component: Listing,
});

function Listing() {
  const { id } = Route.useParams();
  const { license } = Route.useSearch();

  const listing = useQuery({ queryKey: ["listing", id], queryFn: () => api.listing(id) });
  const lic = useQuery({
    queryKey: ["license", license],
    queryFn: () => api.license(license as string),
    enabled: !!license,
    refetchInterval: (q) => (q.state.data?.status === "paid" ? false : 2000),
  });
  const buy = useMutation({
    mutationFn: () => api.buyListing(id),
    onSuccess: (r) => {
      window.location.href = r.checkout_url;
    },
  });

  const l = listing.data;
  const paid = lic.data?.status === "paid" && lic.data.download_url;

  return (
    <MarketPage back>
      {listing.isPending ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : listing.isError || !l ? (
        <ErrorState title="This model is not available">
          <p>{listing.error?.message}</p>
          <Button variant="outline" render={<Link to="/market" />}>
            All models
          </Button>
        </ErrorState>
      ) : (
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-semibold text-2xl tracking-tight">{l.title}</h1>
              <p className="text-[13px] text-ink-2">
                From the question: <span className="text-ink">{l.question}</span>
              </p>
            </div>
            {l.summary && (
              <p className="max-w-[62ch] text-[14px] text-ink-2 leading-relaxed">{l.summary}</p>
            )}
            <div className="space-y-2">
              <h2 className="font-medium text-[12px] text-ink-3 uppercase tracking-wide">
                Measured
              </h2>
              <Metrics metrics={l.metrics} />
            </div>
            <Link
              to="/p/$id"
              params={{ id: l.project_id }}
              className="inline-block text-[13px] text-brand-ink underline"
            >
              Read the research behind it
            </Link>
          </div>

          <aside className="h-fit space-y-4 rounded-xl border border-line bg-surface p-4">
            <p className="font-mono font-semibold text-2xl">{price(l)}</p>
            <dl className="space-y-1 font-mono text-[11.5px] text-ink-3">
              <div className="flex justify-between">
                <dt>File</dt>
                <dd>{size(l.size)} tar</dd>
              </div>
              <div className="flex justify-between">
                <dt>Listed</dt>
                <dd>{day(l.created_at)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>sha256</dt>
                <dd className="truncate" title={l.sha256}>
                  {l.sha256.slice(0, 12)}
                </dd>
              </div>
            </dl>

            {paid ? (
              <Button
                className="w-full"
                render={<a href={lic.data?.download_url ?? ""} download />}
              >
                <DownloadIcon /> Download model
              </Button>
            ) : license && !lic.isError ? (
              <p className="flex items-center gap-2 text-[13px] text-ink-2" role="status">
                <Spinner /> Waiting for CREEM to confirm the payment
              </p>
            ) : (
              <Button className="w-full" disabled={buy.isPending} onClick={() => buy.mutate()}>
                {buy.isPending ? <Spinner /> : null} Buy for {price(l)}
              </Button>
            )}
            {buy.isError && (
              <p role="alert" className="text-[12.5px] text-red">
                {buy.error.message}
              </p>
            )}
            {license && lic.isError && (
              <p role="alert" className="text-[12.5px] text-red">
                {lic.error.message}{" "}
                <Link to="/market/$id" params={{ id }} className="underline">
                  Start over
                </Link>
              </p>
            )}
          </aside>
        </div>
      )}
    </MarketPage>
  );
}
