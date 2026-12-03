import { type LucideIcon, PlayIcon, SparklesIcon } from "lucide-react";
import type { FileRoutesByTo } from "@/routeTree.gen";

/** How the command menu's shortcut is written on this machine. */
export const COMMAND_SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘ K" : "Ctrl K";

/** The screens the shell links to. The sidebar, the mobile menu and the command menu all read this. */
export const NAV: {
  to: keyof FileRoutesByTo;
  label: string;
  icon: LucideIcon;
}[] = [
  { to: "/", label: "Ask", icon: SparklesIcon },
  { to: "/demo", label: "Demo run", icon: PlayIcon },
];
