import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Workspace } from "@/components/research/Workspace";
import { demoProject } from "@/lib/research/demo";

export const Route = createFileRoute("/demo")({
  staticData: { title: "Demo run" },
  component: Demo,
});

function Demo() {
  const [start, setStart] = useState(() => Date.now());
  const [approvedAt, setApprovedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const { project, events } = demoProject(start, now, approvedAt);
  return (
    <Workspace
      project={project}
      events={events}
      demo
      approving={false}
      shortfall={null}
      onApprove={() => setApprovedAt(Date.now())}
      onCheckout={() => {}}
      onAsk={() => {
        setStart(Date.now());
        setApprovedAt(null);
      }}
    />
  );
}
