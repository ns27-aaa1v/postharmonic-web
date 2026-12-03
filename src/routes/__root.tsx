import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/shell/app-shell";
import { EmptyState } from "@/components/states";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  notFoundComponent: () => (
    <div className="px-5 py-6 md:px-8">
      <EmptyState title="No screen at this address">
        <p>The link may be old, or the screen has not been built yet.</p>
        <Link to="/" className="text-brand-ink underline">
          Go to the start
        </Link>
      </EmptyState>
    </div>
  ),
});
