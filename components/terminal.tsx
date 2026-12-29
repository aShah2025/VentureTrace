"use client";

import { useMemo, useState } from "react";
import { analyze, type Inputs } from "@/lib/engine";
import { PRESETS } from "@/lib/presets";
import { AnalysisTabs } from "./analysis-tabs";
import { Intro } from "./intro";
import { KpiStrip } from "./kpi-strip";
import { LeverRail } from "./lever-rail";
import { Masthead } from "./masthead";
import { Methodology } from "./methodology";
import { PresetBar } from "./preset-bar";
import { SummaryBanner } from "./summary-banner";

export type Baseline = { name: string; inputs: Inputs };

const sameInputs = (a: Inputs, b: Inputs) =>
  (Object.keys(a) as (keyof Inputs)[]).every((key) => a[key] === b[key]);

export const Terminal = () => {
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const [inputs, setInputs] = useState<Inputs>(PRESETS[0].inputs);
  const [baseline, setBaseline] = useState<Baseline | null>(null);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const isEdited = !sameInputs(inputs, preset.inputs);
  const scenarioName = isEdited ? `${preset.name}, edited` : preset.name;

  const analysis = useMemo(() => analyze(inputs), [inputs]);
  const pinned = useMemo(
    () => (baseline ? { name: baseline.name, analysis: analyze(baseline.inputs) } : null),
    [baseline],
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-10 sm:px-6">
      <Masthead
        isPinned={baseline !== null}
        canReset={isEdited}
        onPin={() => setBaseline({ name: scenarioName, inputs })}
        onReset={() => setInputs(preset.inputs)}
      />
      <Intro />
      <PresetBar
        activeId={presetId}
        isEdited={isEdited}
        onSelect={(next) => {
          setPresetId(next.id);
          setInputs(next.inputs);
        }}
      />
      <SummaryBanner analysis={analysis} />
      <main className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:sticky lg:top-4 lg:col-span-4">
          <LeverRail
            inputs={inputs}
            onChange={(key, value) => setInputs((current) => ({ ...current, [key]: value }))}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
          <KpiStrip analysis={analysis} pinned={pinned} onUnpin={() => setBaseline(null)} />
          <AnalysisTabs analysis={analysis} scenarioName={scenarioName} />
        </div>
      </main>
      <Methodology />
    </div>
  );
};
