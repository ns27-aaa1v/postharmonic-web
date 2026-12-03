import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useCredits } from "@/components/research/Account";
import { Spinner } from "@/components/ui/spinner";

export const Route = createFileRoute("/credits/return")({
  validateSearch: (s: Record<string, unknown>): { project?: string } => ({
    project: typeof s.project === "string" && s.project ? s.project : undefined,
  }),
  staticData: { title: "Credits" },
  component: CreditsReturn,
});

const GIVE_UP_MS = 30_000;

function CreditsReturn() {
  const { project } = Route.useSearch();
  const credits = useCredits();
  const first = useRef<number | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, []);

  const balance = credits.data?.balance;
  if (balance != null && first.current === null) first.current = balance;
  const rose = balance != null && first.current !== null && balance > first.current;

  return (
    <main className="ph-mono dark flex h-full min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center text-foreground">
      {rose ? (
        <>
          <h1 className="text-lg font-medium">Credits added</h1>
          <p className="text-muted-foreground tabular-nums">{credits.data?.available} available.</p>
        </>
      ) : gaveUp ? (
        <>
          <h1 className="text-lg font-medium">No change in your balance yet</h1>
          <p className="text-muted-foreground">The payment can take a minute to confirm.</p>
        </>
      ) : (
        <>
          <Spinner />
          <h1 className="text-lg font-medium">Waiting for your credits…</h1>
        </>
      )}
      <Link
        to={project ? "/p/$id" : "/"}
        params={project ? { id: project } : undefined}
        className="text-sm text-brand-ink hover:underline"
      >
        {project ? "Back to the project" : "Back to start"}
      </Link>
    </main>
  );
}
