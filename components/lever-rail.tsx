import type { Inputs } from "@/lib/engine";
import { LEVER_GROUPS } from "@/lib/presets";
import { Lever } from "./lever";

type LeverRailProps = {
  inputs: Inputs;
  onChange: (key: keyof Inputs, value: number) => void;
};

export const LeverRail = ({ inputs, onChange }: LeverRailProps) => (
  <section aria-label="Financial levers" className="border border-line bg-paper">
    {LEVER_GROUPS.map((group) => (
      <fieldset key={group.title} className="border-b border-line px-4 pb-3 last:border-b-0">
        <legend className="float-left mb-1 w-full pt-3 font-serif text-xl font-medium">
          {group.title}
        </legend>
        <div className="clear-both flex flex-col gap-2.5">
          {group.levers.map((spec) => (
            <Lever
              key={spec.key}
              spec={spec}
              value={inputs[spec.key]}
              onChange={(value) => onChange(spec.key, value)}
            />
          ))}
        </div>
      </fieldset>
    ))}
  </section>
);
