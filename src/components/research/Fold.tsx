import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Spinner } from "@/components/ui/spinner";

/** Secondary detail behind one quiet line: closed until the reader asks for it. */
export function Fold({
  label,
  meta,
  live,
  className,
  children,
}: {
  label: ReactNode;
  meta?: ReactNode;
  live?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Collapsible className={className}>
      <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-md py-1 text-left text-xs text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
        {live ? (
          <Spinner className="size-3.5 shrink-0" />
        ) : (
          <ChevronRightIcon className="size-3.5 shrink-0 transition-transform duration-150 ease-out group-data-[panel-open]:rotate-90 motion-reduce:transition-none" />
        )}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {meta && <span className="shrink-0 tabular-nums">{meta}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
