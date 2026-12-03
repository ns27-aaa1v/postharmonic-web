import { useNavigate } from "@tanstack/react-router";
import { MoonIcon, PaletteIcon, SunIcon } from "lucide-react";
import { useEffect } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { SKINS, setAppearance } from "@/lib/appearance";
import { NAV } from "./nav";

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command menu"
      description="Go to a screen or change how the app looks."
      className="shadow-lg sm:max-w-md"
    >
      <Command>
        <CommandInput placeholder="Go to a screen or change the look" />
        <CommandList>
          <CommandEmpty>Nothing matches that.</CommandEmpty>
          <CommandGroup heading="Screens">
            {NAV.map((item) => (
              <CommandItem key={item.to} onSelect={() => run(() => navigate({ to: item.to }))}>
                <item.icon />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Look">
            {SKINS.map((skin) => (
              <CommandItem key={skin} onSelect={() => run(() => setAppearance({ skin }))}>
                <PaletteIcon />
                <span>
                  Use the <span className="capitalize">{skin}</span> skin
                </span>
              </CommandItem>
            ))}
            <CommandItem onSelect={() => run(() => setAppearance({ theme: "light" }))}>
              <SunIcon />
              Light theme
            </CommandItem>
            <CommandItem onSelect={() => run(() => setAppearance({ theme: "dark" }))}>
              <MoonIcon />
              Dark theme
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
