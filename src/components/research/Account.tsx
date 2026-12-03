import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CoinsIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/research/api";
import type { LedgerEntry } from "@/lib/research/types";
import { BrandBadge, BrandMark } from "./brand";

const euros = (cents: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);

export const useCredits = () =>
  useQuery({ queryKey: ["credits"], queryFn: api.credits, refetchInterval: 10_000 });

// Amounts arrive unsigned. Only grants and charges move the balance; a hold and its release
// move credits in and out of "held".
const SIGN: Record<LedgerEntry["kind"], { mark: string; cls: string }> = {
  grant: { mark: "+", cls: "text-green" },
  charge: { mark: "−", cls: "text-orange" },
  hold: { mark: "", cls: "text-muted-foreground" },
  release: { mark: "", cls: "text-muted-foreground" },
};

/** Available credits in the top bar; opens the account dialog. */
export function CreditsMeter({ onClick }: { onClick: () => void }) {
  const { data } = useCredits();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Credits"
      title="Credits available"
      className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs text-muted-foreground tabular-nums outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <CoinsIcon className="size-3.5" />
      {data ? data.available : "–"}
    </button>
  );
}

export function Account({
  open,
  onOpenChange,
  projectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string;
}) {
  const { data } = useCredits();
  const checkout = useMutation({
    mutationFn: (pack: string) => api.checkout(pack, projectId ?? ""),
    onSuccess: ({ checkout_url }) => window.location.assign(checkout_url),
    onError: () => toast.error("Could not start checkout. Try again."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ph-mono dark max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Account</DialogTitle>
          <DialogDescription>Credits, purchases and the ledger.</DialogDescription>
          <BrandBadge brand="creem" className="self-start">
            payments
          </BrandBadge>
        </DialogHeader>
        {!data ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <div className="flex flex-col gap-5 text-sm">
            <dl className="grid grid-cols-3 gap-3">
              {(
                [
                  ["Balance", data.balance],
                  ["Held", data.held],
                  ["Available", data.available],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="font-medium text-base tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            <section>
              <h3 className="mb-2 font-medium">Packs</h3>
              <ul className="flex flex-col gap-1.5">
                {data.packs.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                  >
                    <span className="tabular-nums">
                      {p.credits} credits{" "}
                      <span className="text-muted-foreground">· {euros(p.price_cents)}</span>
                    </span>
                    <Button
                      size="sm"
                      disabled={checkout.isPending || !projectId}
                      onClick={() => checkout.mutate(p.id)}
                    >
                      {checkout.isPending && checkout.variables === p.id ? "Opening…" : "Buy"}
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                Paid through <BrandMark brand="creem" size={12} /> CREEM
                {!projectId && " · open a project to buy"}
              </p>
            </section>

            <section>
              <h3 className="mb-2 font-medium">Ledger</h3>
              {data.ledger.length === 0 ? (
                <p className="text-muted-foreground">No entries yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {[...data.ledger]
                    .sort((a, b) => b.ts.localeCompare(a.ts))
                    .map((e) => (
                      <li key={e.id} className="flex items-baseline gap-3 py-1.5">
                        <span className="w-28 shrink-0 text-muted-foreground tabular-nums">
                          {new Date(e.ts).toLocaleString(undefined, {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                        <span className="w-14 shrink-0">{e.kind}</span>
                        <span
                          className={`w-12 shrink-0 text-right tabular-nums ${SIGN[e.kind].cls}`}
                        >
                          {SIGN[e.kind].mark}
                          {Math.abs(e.credits)}
                        </span>
                        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
                          {e.creem_ref && <BrandMark brand="creem" size={12} />}
                          <span className="truncate font-mono">{e.creem_ref}</span>
                        </span>
                        {e.project_id && (
                          <Link
                            to="/p/$id"
                            params={{ id: e.project_id }}
                            onClick={() => onOpenChange(false)}
                            className="text-brand-ink hover:underline"
                          >
                            project
                          </Link>
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
