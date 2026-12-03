import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** One entry per file in src/skins/. */
export const SKINS = ["quiet", "enamel"] as const;
export type Skin = (typeof SKINS)[number];
export type Theme = "light" | "dark";
export type Appearance = { skin: Skin; theme: Theme };

// The inline script in index.html reads these same keys before first paint.
const SKIN_KEY = "kit:skin";
const THEME_KEY = "kit:theme";

const root = document.documentElement;
const listeners = new Set<() => void>();

let current: Appearance = {
  skin: SKINS.find((skin) => skin === root.dataset.skin) ?? "quiet",
  theme: root.classList.contains("dark") ? "dark" : "light",
};

function apply(next: Appearance) {
  root.dataset.skin = next.skin;
  root.classList.toggle("dark", next.theme === "dark");
  current = next;
  // Flushed so the view transition's snapshot includes React's own update.
  flushSync(() => {
    for (const listener of listeners) listener();
  });
}

/** Change skin, theme or both. The new look wipes in from the top right corner. */
export function setAppearance(change: Partial<Appearance>) {
  // Only what was chosen is stored, so picking a skin leaves the theme to follow
  // the system setting on the next load.
  try {
    if (change.skin) localStorage.setItem(SKIN_KEY, change.skin);
    if (change.theme) localStorage.setItem(THEME_KEY, change.theme);
  } catch {
    // Storage is blocked or full. The change still applies for this visit.
  }
  const next = { ...current, ...change };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || still) {
    apply(next);
    return;
  }
  const transition = document.startViewTransition(() => apply(next));
  transition.ready.then(() => {
    // A triangle growing from the corner: its long edge stays at 45° and has
    // crossed the whole viewport once its legs are one width plus one height.
    const reach = "calc(100vw + 100vh)";
    root.animate(
      {
        clipPath: [
          "polygon(100% 0, 100% 0, 100% 0)",
          `polygon(calc(100% - ${reach}) 0, 100% 0, 100% ${reach})`,
        ],
      },
      {
        duration: 520,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, () => current);
}
