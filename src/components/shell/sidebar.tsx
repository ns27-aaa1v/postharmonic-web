import { Link, useRouterState } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Kbd } from "@/components/ui/kbd";
import { Mark } from "./logo";
import { COMMAND_SHORTCUT, NAV } from "./nav";

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const active = NAV.find((item) => pathname.startsWith(item.to))?.to;
  const [hovered, setHovered] = useState<string | null>(null);
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // One highlight glides between items instead of each item fading its own.
  useLayoutEffect(() => {
    const list = listRef.current;
    const target = itemRefs.current[hovered ?? active ?? ""];
    if (!list || !target) {
      setBox(null);
      return;
    }
    const listTop = list.getBoundingClientRect().top;
    const rect = target.getBoundingClientRect();
    setBox({ top: rect.top - listTop, height: rect.height });
  }, [hovered, active]);

  return (
    <aside className="hidden w-58 shrink-0 flex-col gap-3 bg-canvas p-2 shadow-[inset_-1px_0_0_var(--line)] md:flex">
      <div className="flex items-center gap-2.5 px-1.5 pt-1.5">
        <span className="flex size-7 items-center justify-center rounded-control bg-ink text-page">
          <Mark className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-[13px] text-ink leading-tight">
            postharmonic
          </span>
          <span className="block truncate text-[11px] text-ink-3 leading-tight">
            Autonomous ML research
          </span>
        </span>
      </div>

      <button
        type="button"
        onClick={onSearch}
        className="flex h-8 items-center gap-2 rounded-control bg-inset px-2.5 text-ink-3 shadow-hairline transition-colors duration-100 hover:text-ink-2 active:translate-y-px"
      >
        <SearchIcon className="size-3.5" strokeWidth={2} />
        <span className="flex-1 text-left text-[12.5px]">Search</span>
        <Kbd>{COMMAND_SHORTCUT}</Kbd>
      </button>

      <nav aria-label="Screens">
        {/* biome-ignore lint/a11y/noStaticElementInteractions: clears the hover highlight; the links handle input */}
        <div
          ref={listRef}
          onMouseLeave={() => setHovered(null)}
          className="relative flex flex-col gap-px"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 rounded-chip bg-hover transition-[top,height,opacity] duration-200 ease-out-strong"
            style={{
              top: box?.top ?? 0,
              height: box?.height ?? 0,
              opacity: box ? 1 : 0,
            }}
          />
          {NAV.map((item) => {
            const isActive = item.to === active;
            return (
              <Link
                key={item.to}
                to={item.to}
                ref={(element) => {
                  itemRefs.current[item.to] = element;
                }}
                onMouseEnter={() => setHovered(item.to)}
                onFocus={() => setHovered(item.to)}
                onBlur={() => setHovered(null)}
                className="relative flex items-center gap-2 rounded-chip px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
              >
                <item.icon
                  className={`size-3.5 ${isActive ? "text-ink" : "text-ink-3"}`}
                  strokeWidth={1.8}
                />
                <span
                  className={`truncate text-[13px] ${isActive ? "font-medium text-ink" : "text-ink-2"}`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
