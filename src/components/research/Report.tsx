import type { ComponentProps } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { MetricRef, SourceRef } from "@/components/research/cite";
import type { Findings } from "@/lib/research/types";

type Node = { type: string; value?: string; children?: Node[]; [k: string]: unknown };

const CITE = /\[(S\d+|E\d+:[\w.-]+)\]/;

const citeNode = (token: string): Node => ({
  type: "cite",
  data: { hName: "x-cite", hProperties: { dataToken: token } },
  children: [],
});

function walk(node: Node) {
  if (!node.children) return;
  node.children = node.children.flatMap((child) => {
    if (child.type !== "text" || child.value == null) {
      walk(child);
      return [child];
    }
    return child.value
      .split(CITE)
      .map((part, i): Node | null =>
        i % 2 ? citeNode(part) : part ? { type: "text", value: part } : null,
      )
      .filter((n): n is Node => n != null);
  });
}

// Only text nodes are split, so code spans and blocks keep their brackets.
const remarkCite = () => (tree: Node) => walk(tree);

type P<T extends keyof React.JSX.IntrinsicElements> = ComponentProps<T> & { node?: unknown };

export function Report({
  findings,
  onOpenSource,
}: {
  findings: Findings;
  onOpenSource: (id: string) => void;
}) {
  const components = {
    "x-cite": (props: Record<string, unknown>) => {
      const token = String(props["data-token"]);
      return token.startsWith("S") ? (
        <SourceRef id={token} onOpen={onOpenSource} />
      ) : (
        <MetricRef token={token} findings={findings} />
      );
    },
    h1: ({ node: _, ...p }: P<"h1">) => (
      <h3 className="mt-5 mb-1.5 text-base font-semibold first:mt-0" {...p} />
    ),
    h2: ({ node: _, ...p }: P<"h2">) => <h4 className="mt-4 mb-1 text-sm font-semibold" {...p} />,
    h3: ({ node: _, ...p }: P<"h3">) => <h5 className="mt-3 mb-1 text-sm font-semibold" {...p} />,
    p: ({ node: _, ...p }: P<"p">) => (
      <p className="my-2 max-w-prose text-sm leading-relaxed" {...p} />
    ),
    ul: ({ node: _, ...p }: P<"ul">) => (
      <ul className="my-2 max-w-prose list-disc pl-5 text-sm leading-relaxed" {...p} />
    ),
    ol: ({ node: _, ...p }: P<"ol">) => (
      <ol className="my-2 max-w-prose list-decimal pl-5 text-sm leading-relaxed" {...p} />
    ),
    code: ({ node: _, ...p }: P<"code">) => (
      <code className="rounded-sm bg-muted px-1 py-px font-mono text-xs" {...p} />
    ),
    pre: ({ node: _, ...p }: P<"pre">) => (
      <pre
        className="my-2 overflow-x-auto rounded-lg bg-muted p-3 [&_code]:bg-transparent [&_code]:p-0"
        {...p}
      />
    ),
    a: ({ node: _, ...p }: P<"a">) => (
      <a className="text-brand-ink underline" target="_blank" rel="noreferrer" {...p} />
    ),
    blockquote: ({ node: _, ...p }: P<"blockquote">) => (
      <blockquote
        className="my-2 max-w-prose border-l-2 border-border pl-3 text-muted-foreground"
        {...p}
      />
    ),
    table: ({ node: _, ...p }: P<"table">) => (
      <div className="my-3 overflow-x-auto">
        <table className="border-collapse text-sm tabular-nums" {...p} />
      </div>
    ),
    th: ({ node: _, ...p }: P<"th">) => (
      <th className="border border-border bg-muted px-2 py-1 text-left font-medium" {...p} />
    ),
    td: ({ node: _, ...p }: P<"td">) => <td className="border border-border px-2 py-1" {...p} />,
  } as unknown as Components;

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkCite]} components={components}>
      {findings.report_md}
    </ReactMarkdown>
  );
}
