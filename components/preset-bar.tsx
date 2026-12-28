import { percent, unitMoney } from "@/lib/format";
import { PRESETS, type Preset } from "@/lib/presets";

type PresetBarProps = {
  activeId: string;
  isEdited: boolean;
  onSelect: (preset: Preset) => void;
};

export const PresetBar = ({ activeId, isEdited, onSelect }: PresetBarProps) => (
  <nav aria-label="Benchmark archetypes" className="mt-4">
    <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
      {PRESETS.map((preset) => {
        const isActive = preset.id === activeId;
        return (
          <li key={preset.id} className="flex">
            <button
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(preset)}
              className={`w-full border-t-2 px-4 py-2.5 text-left transition-colors focus-visible:-outline-offset-2 ${
                isActive ? "border-ink bg-paper" : "border-transparent bg-canvas hover:bg-sand"
              }`}
            >
              <span className="flex items-baseline justify-between gap-2 text-sm font-semibold">
                {preset.name}
                {isActive && isEdited && (
                  <span className="text-xs font-normal text-warn-ink">Edited</span>
                )}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{preset.tag}</span>
              <span className="num mt-1 block text-[11px] text-muted">
                {unitMoney(preset.inputs.arpu)}/mo, {unitMoney(preset.inputs.cac)} CAC, {percent(preset.inputs.churn)} churn
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);
