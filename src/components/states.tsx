import { CheckIcon, CopyIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * The empty and error states every screen uses. Loading has no shared
 * component: a screen shows Skeleton blocks in the shape of its own content.
 */
export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-[60ch]">
      <h2 className="font-medium text-[15px] text-ink">{title}</h2>
      <div className="mt-1.5 flex flex-col items-start gap-3 text-ink-2">{children}</div>
    </div>
  );
}

export function ErrorState({
  title,
  children,
  onRetry,
}: {
  title: string;
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="max-w-[60ch]">
      <h2 className="flex items-center gap-2 font-medium text-[15px] text-ink">
        <span aria-hidden className="size-2 rounded-full bg-red" />
        {title}
      </h2>
      <div className="mt-1.5 flex flex-col items-start gap-3 text-ink-2">
        {children}
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

/** A shell command the reader is meant to run, with a copy button. */
export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      // There is no clipboard on an http address such as a LAN IP, and a browser may refuse the write.
      toast.error("Could not copy the command", {
        description: "Select it and copy it by hand.",
      });
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <span className="inline-flex items-center gap-1 rounded-control bg-inset py-0.5 pr-0.5 pl-2.5 shadow-hairline">
      <code className="font-mono text-[12px] text-ink">{command}</code>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy command"}
      >
        {copied ? <CheckIcon className="text-green" /> : <CopyIcon />}
      </Button>
    </span>
  );
}
