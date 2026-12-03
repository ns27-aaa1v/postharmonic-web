import { useEffect, useState } from "react";
import type { Project, RunEvent, Shortfall } from "@/lib/research/types";
import { Canvas, stageTab, TABS, type Tab } from "./Canvas";
import { Chat } from "./Chat";
import "./research.css";

const eur = (credits: number) => `€${(credits / 10).toFixed(2)}`;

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // follow the project into every new stage, even after the reader picked a tab
  useEffect(() => setTab(auto), [auto]);
  const pick = (t: string) => setTab(t as Tab);
  const openSource = (id: string) => {
    setSelectedId(id);
    setTab("map");
  };

  // 1–5 jump between canvas tabs (not while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) setTab(TABS[n - 1]);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const run = project.run;
  return (
    <div className="ph-ws">
      <div className="ph-glow" aria-hidden="true" />
      <header className="ph-top">
        <span className={`ph-status ph-s-${project.status}`} role="status"><i />{project.status}</span>
        <h1 title={project.question}>{project.question}</h1>
        {run && (
          <div
            className="ph-meter"
            aria-label="Credits"
            title="Held: set aside when you approve. Charged: what the run used. Released: the rest, returned to your balance."
          >
            {run.credits_charged == null ? (
              <><span>Held</span><b>{run.credits_reserved}</b><span>credits</span></>
            ) : (
              <><span>Charged</span><b>{run.credits_charged}</b><span>{eur(run.credits_charged)} · {run.credits_reserved - run.credits_charged} released</span></>
            )}
          </div>
        )}
        {props.demo && <span className="ph-demo" title="Scripted data: real papers, made-up run numbers">Demo</span>}
      </header>
      <Chat {...props} onShow={pick} onOpenSource={openSource} />
      <Canvas project={project} events={props.events} tab={tab} onTab={pick} selectedId={selectedId} onSelect={setSelectedId} onOpenSource={openSource} onAsk={props.onAsk} />
    </div>
  );
}
