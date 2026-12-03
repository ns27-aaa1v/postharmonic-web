import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BrandBadge } from "@/components/research/brand";
import { Mark } from "@/components/shell/logo";
import type { Listing } from "@/lib/research/types";
import "@/components/research/research.css";

export const price = (l: Pick<Listing, "price_cents" | "currency">) =>
  new Intl.NumberFormat("en", { style: "currency", currency: l.currency }).format(
    l.price_cents / 100,
  );

export const size = (bytes: number) =>
  bytes >= 1e9
    ? `${(bytes / 1e9).toFixed(1)} GB`
    : bytes >= 1e6
      ? `${(bytes / 1e6).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1e3))} KB`;

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });

export function Metrics({ metrics, max }: { metrics: Listing["metrics"]; max?: number }) {
  if (metrics.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {metrics.slice(0, max).map((m) => (
        <li
          key={m.name}
          className="rounded-md border border-line bg-inset px-2 py-0.5 font-mono text-[11px] text-ink-2"
        >
          {m.name} <span className="text-ink">{Number(m.value.toFixed(4))}</span>
        </li>
      ))}
    </ul>
  );
}

export function MarketPage({ children, back }: { children: ReactNode; back?: boolean }) {
  return (
    <div className="ph-mono dark min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-[1040px] items-center justify-between px-5 py-5">
        <Link to="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
          <Mark className="size-5 text-brand-ink" />
          postharmonic
        </Link>
        <span className="flex items-center gap-2 text-[12px] text-ink-3">
          Paid through <BrandBadge brand="creem" />
        </span>
      </header>
      <main className="mx-auto w-full max-w-[1040px] px-5 pb-16">
        {back && (
          <Link
            to="/market"
            className="mb-4 inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink"
          >
            <ArrowLeftIcon className="size-3.5" /> All models
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}
