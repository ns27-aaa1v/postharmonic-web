import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "@/components/states";

export const Route = createFileRoute("/")({
  component: () => (
    <div className="px-5 py-6 md:px-8">
      <EmptyState title="postharmonic">
        <p>Ask a research question. The workspace is coming together.</p>
      </EmptyState>
    </div>
  ),
});
