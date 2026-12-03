import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Brand = "keenable" | "verda" | "boat" | "claude" | "creem";

export const BRANDS: Record<Brand, { name: string; role: string; logo: string }> = {
  keenable: { name: "Keenable", role: "search & fetch", logo: "/brands/keenable.png" },
  verda: { name: "Verda", role: "GPU", logo: "/brands/verda.svg" },
  boat: { name: "Boat", role: "agent VM", logo: "/brands/boat.svg" },
  claude: { name: "Claude Code", role: "agent", logo: "/brands/claude.svg" },
  creem: { name: "CREEM", role: "credits", logo: "/brands/creem.png" },
};

export function BrandMark({
  brand,
  size = 14,
  className,
}: {
  brand: Brand;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={BRANDS[brand].logo}
      alt=""
      width={size}
      height={size}
      // CREEM's mark is dark on transparent and vanishes on dark surfaces.
      className={cn(
        "shrink-0 rounded-[3px] object-contain",
        brand === "creem" && "bg-white p-px",
        className,
      )}
      style={{ width: size, height: size }}
    />
  );
}

export function BrandBadge({
  brand,
  children,
  className,
}: {
  brand: Brand;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pr-2 pl-1 font-medium text-[11px] text-ink-2 leading-none",
        className,
      )}
    >
      <BrandMark brand={brand} size={14} />
      {BRANDS[brand].name}
      {children != null && <span className="text-ink-3">{children}</span>}
    </span>
  );
}

export type Classified = { brand: Brand; label?: string; text: string; mono?: boolean };

const WEB_HINT = /ph web (search|fetch)/;

function parseTool(message: string): Classified {
  let o: Record<string, unknown> | null = null;
  try {
    const v = JSON.parse(message);
    if (v && typeof v === "object") o = v;
  } catch {
    // plain-text tool message
  }
  if (!o) return { brand: "claude", text: message };
  const path = typeof o.file_path === "string" ? o.file_path : null;
  if (path) return { brand: "claude", label: "Read", text: path.replace(/^\/work\//, "") };
  if (typeof o.command === "string") {
    const cmd = o.command.replace(/^cd \/work;\s*/, "");
    const web = WEB_HINT.exec(cmd);
    if (web)
      return {
        brand: "keenable",
        label: web[1] === "fetch" ? "Fetch" : "Search",
        text: cmd,
        mono: true,
      };
    if (/ph gpu/.test(cmd)) return { brand: "verda", label: "GPU job", text: cmd, mono: true };
    return { brand: "claude", text: cmd, mono: true };
  }
  const first = Object.values(o).find((x) => typeof x === "string");
  return { brand: "claude", text: typeof first === "string" ? first : message };
}

export function classifyEvent(ev: { source: string; type: string; message: string }): Classified {
  const { type, message } = ev;
  if (type === "web" || (type === "step" && /\bweb (search|fetch)\b/.test(message))) {
    const m = /(?:search|fetch)\b/.exec(message);
    const fetch = m?.[0] === "fetch";
    const q =
      /search '(.*)' as of/.exec(message)?.[1] ??
      /web search: (.*?) \(\d+ results/.exec(message)?.[1];
    const u = /(https?:\/\/\S+)/.exec(message)?.[1];
    return { brand: "keenable", label: fetch ? "Fetch" : "Search", text: q ?? u ?? message };
  }
  if (type === "tool") return parseTool(message);
  if (ev.source === "agent") return { brand: "claude", text: message };
  if (type === "experiment" || type === "heartbeat" || type === "metric" || type === "step")
    return { brand: "verda", label: type === "experiment" ? "GPU job" : undefined, text: message };
  return { brand: "boat", text: message };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function summarizeServices(evs: { source: string; type: string; message: string }[]) {
  const count = (f: (e: (typeof evs)[number]) => boolean) => evs.filter(f).length;
  const fetches = evs.filter((e) => e.type === "web" && classifyEvent(e).label === "Fetch").length;
  const searches = count((e) => e.type === "web") - fetches;
  const jobs = count((e) => e.type === "experiment");
  const steps = count((e) => e.source === "agent" && e.type !== "result");
  const errors = count((e) => e.type === "error");
  return [
    searches && plural(searches, "Keenable search", "Keenable searches"),
    fetches && plural(fetches, "Keenable fetch", "Keenable fetches"),
    jobs && plural(jobs, "Verda GPU job"),
    steps && plural(steps, "agent step"),
    errors && plural(errors, "error"),
  ].filter(Boolean) as string[];
}

export function EventWhat({
  ev,
  badge,
}: {
  ev: { source: string; type: string; message: string };
  badge?: boolean;
}) {
  const c = classifyEvent(ev);
  return (
    <>
      {badge ? (
        <BrandBadge brand={c.brand} />
      ) : (
        <BrandMark brand={c.brand} size={13} className="translate-y-[2px] self-start" />
      )}
      <span className="min-w-0 flex-1 break-words text-ink">
        {c.label && <span className="mr-1.5 font-medium text-ink-2">{c.label}</span>}
        <span className={c.mono ? "break-all font-mono text-[12px]" : undefined}>
          {c.mono && c.text.length > 160 ? `${c.text.slice(0, 160)}…` : c.text}
        </span>
      </span>
    </>
  );
}
