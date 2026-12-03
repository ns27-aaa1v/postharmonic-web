import { useEffect, useRef, useState } from "react";
import type { Project, RunEvent, Shortfall } from "@/lib/research/types";
import { Canvas, stageTab, type Tab } from "./Canvas";
import { Chat } from "./Chat";
import "./research.css";

/** The research screen: the conversation on the left, the live visual on the right. */
export function Workspace(props: {
  project: Project;
  events: RunEvent[];
  demo?: boolean;
  onApprove: () => void;
  approving: boolean;
  shortfall: Shortfall | null;
  onCheckout: () => void;
  onAsk: (q: string) => void;
}) {
  const { project } = props;
  const auto = stageTab(project);
  const [tab, setTab] = useState<Tab>(auto);
  const pinned = useRef(false);
  // follow the project from stage to stage unless the reader picked a tab themselves
  useEffect(() => {
    if (!pinned.current) setTab(auto);
  }, [auto]);
  const pick = (t: string) => {
    pinned.current = t !== auto;
    setTab(t as Tab);
  };

  return (
    <div className="ph-ws">
      <div className="ph-glow" aria-hidden="true" />
      <header className="ph-top">
        <span className={`ph-status ph-s-${project.status}`}><i />{project.status}</span>
        <h1>{project.question}</h1>
        {props.demo && <span className="ph-demo" title="Scripted data: real papers, made-up run numbers">demo</span>}
      </header>
      <Chat {...props} onShow={pick} />
      <Canvas project={project} events={props.events} tab={tab} onTab={pick} />
    </div>
  );
}
