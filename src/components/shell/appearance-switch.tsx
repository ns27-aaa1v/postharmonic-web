import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SKINS, setAppearance, useAppearance } from "@/lib/appearance";

/** Skin picker and light/dark toggle. Either one re-inks the whole app. */
export function AppearanceSwitch() {
  const { skin, theme } = useAppearance();
  const other = theme === "dark" ? "light" : "dark";

  return (
    <div className="flex items-center gap-1.5">
      <fieldset className="flex rounded-control bg-inset p-0.5 shadow-hairline">
        <legend className="sr-only">Skin</legend>
        {SKINS.map((name) => (
          <label
            key={name}
            className="rounded-chip px-2 py-1 text-[12px] text-ink-2 capitalize transition-colors duration-100 has-checked:bg-surface has-checked:font-medium has-checked:text-ink has-checked:shadow-btn has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="skin"
              value={name}
              checked={skin === name}
              onChange={() => setAppearance({ skin: name })}
              className="sr-only"
            />
            {name}
          </label>
        ))}
      </fieldset>

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Switch to ${other} theme`}
              onClick={() => setAppearance({ theme: other })}
            />
          }
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </TooltipTrigger>
        <TooltipContent>Switch to {other} theme</TooltipContent>
      </Tooltip>
    </div>
  );
}
