import { type KeyboardEvent, type ReactNode, useState } from "react";

/** A card that turns over on click or Enter: the front names the thing, the back explains it.
 *  Written for this repo (React Bits is ruled out by its licence; see README). */
export function FlipCard({ front, back, tone = "e", delay = 0 }: { front: ReactNode; back: ReactNode; tone?: "h" | "e"; delay?: number }) {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  return (
    <div
      className={`ph-flip ph-flip-${tone}${flipped ? " is-flipped" : ""}`}
      style={{ animationDelay: `${delay}s` }}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onClick={toggle}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <div className="ph-flip-inner">
        <div className="ph-flip-face ph-flip-front">{front}</div>
        <div className="ph-flip-face ph-flip-back">{back}</div>
      </div>
    </div>
  );
}
