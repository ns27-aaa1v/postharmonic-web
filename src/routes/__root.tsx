import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { EmptyState } from "@/components/states";

// Agentation is PolyForm Shield, not MIT: development only, through a dynamic import so the
// production bundle never contains it (see README).
const Agentation = import.meta.env.DEV
  ? lazy(() => import("agentation").then((m) => ({ default: m.Agentation })))
  : null;

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: Root,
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

/** The research screens fill the window; everything else sits in the app shell. */
function Root() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const bare =
    path === "/" ||
    path === "/demo" ||
    path.startsWith("/p/") ||
    path.startsWith("/market") ||
    path.startsWith("/credits");
  const dev = Agentation && (
    <Suspense>
      <Agentation endpoint="http://localhost:4747" />
    </Suspense>
  );
  if (bare) {
    return (
      <div className="h-dvh">
        <Outlet />
        {dev}
      </div>
    );
  }
  return (
    <AppShell>
      <Outlet />
      {dev}
    </AppShell>
  );
}
