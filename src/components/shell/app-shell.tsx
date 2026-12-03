import { Link, useMatches } from "@tanstack/react-router";
import { MenuIcon, SearchIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppearanceSwitch } from "./appearance-switch";
import { CommandMenu } from "./command-menu";
import { NAV } from "./nav";
import { Sidebar } from "./sidebar";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** Shown in the top bar and as the document title. */
    title?: string;
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const [searching, setSearching] = useState(false);
  const title = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.title)?.staticData.title,
  });

  return (
    <div className="flex h-dvh bg-page text-ink">
      <title>{title ? `${title} · postharmonic` : "postharmonic"}</title>
      <Sidebar onSearch={() => setSearching(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-11 shrink-0 items-center gap-2 px-3 shadow-[inset_0_-1px_0_var(--line)] md:px-5">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Screens" />
              }
            >
              <MenuIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {NAV.map((item) => (
                <DropdownMenuItem key={item.to} render={<Link to={item.to} />}>
                  <item.icon />
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <h1 className="min-w-0 flex-1 truncate font-medium text-[13px] text-ink">{title}</h1>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Search"
            onClick={() => setSearching(true)}
          >
            <SearchIcon />
          </Button>
          <AppearanceSwitch />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      <CommandMenu open={searching} onOpenChange={setSearching} />
    </div>
  );
}
