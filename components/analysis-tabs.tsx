import { useRef, useState, type KeyboardEvent } from "react";
import type { Analysis } from "@/lib/engine";
import { CohortTab } from "./cohort-tab";
import { MemoTab } from "./memo-tab";
import { RunwayTab } from "./runway-tab";

const TABS = [
  { id: "runway", label: "Will the cash last?", term: "24-Month Runway & Stress Test" },
  { id: "cohort", label: "When do customers pay off?", term: "12-Month Cohort Retention & Payback Matrix" },
  { id: "memo", label: "Would an investor say yes?", term: "VC Deal Memo & Sensitivity Matrix" },
] as const;

type AnalysisTabsProps = { analysis: Analysis; scenarioName: string };

export const AnalysisTabs = ({ analysis, scenarioName }: AnalysisTabsProps) => {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("runway");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(TABS[target].id);
    buttons.current[target]?.focus();
  };

  return (
    <section aria-label="Analysis" className="border border-line bg-paper">
      <div role="tablist" aria-label="Analysis views" className="grid grid-cols-3 gap-px border-b border-line bg-line">
        {TABS.map((tab, index) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                buttons.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls="analysis-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`border-t-2 px-2 py-2.5 text-xs leading-snug transition-colors focus-visible:-outline-offset-2 sm:px-3 sm:text-[13px] ${
                isActive
                  ? "border-ink bg-paper font-semibold"
                  : "border-transparent bg-sand text-muted hover:text-ink"
              }`}
            >
              {tab.label}
              <span className="mt-0.5 hidden text-[11px] font-normal text-muted sm:block">{tab.term}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id="analysis-panel" aria-labelledby={`tab-${active}`} className="p-4 sm:p-5">
        {active === "runway" && <RunwayTab analysis={analysis} />}
        {active === "cohort" && <CohortTab inputs={analysis.inputs} />}
        {active === "memo" && <MemoTab analysis={analysis} scenarioName={scenarioName} />}
      </div>
    </section>
  );
};
