import { useId, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { LeverSpec } from "@/lib/presets";

type LeverProps = {
  spec: LeverSpec;
  value: number;
  onChange: (value: number) => void;
};

const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const withUnit = (value: number, unit: LeverSpec["unit"]) =>
  unit === "$" ? `$${grouped.format(value)}` : `${grouped.format(value)}${unit}`;

export const Lever = ({ spec, value, onChange }: LeverProps) => {
  const { label, hint, unit, min, max, step } = spec;
  const id = useId();
  // Text being typed. Null means "show the live value".
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (next: number) => {
    const decimals = unit === "" ? 0 : 2; // customers are whole people
    return Number(Math.min(max, Math.max(min, next)).toFixed(decimals));
  };

  const parse = (text: string) => {
    const cleaned = text.replace(/[$,%\s]/g, "");
    return cleaned === "" ? NaN : Number(cleaned);
  };

  const handleType = (text: string) => {
    setDraft(text);
    const next = parse(text);
    // Half-typed values can be out of range, so only apply valid ones until blur.
    if (next >= min && next <= max) onChange(clamp(next));
  };

  const handleBlur = () => {
    if (draft !== null) {
      const next = parse(draft);
      if (Number.isFinite(next)) onChange(clamp(next));
    }
    setDraft(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setDraft(null);
      onChange(clamp(value + (event.key === "ArrowUp" ? step : -step)));
    }
  };

  // Native sliders count steps from min. Starting on a multiple of the step
  // (0 rather than 1) lets round values like 40 or 500 land exactly.
  const sliderMin = min % step === 0 || step < 1 ? min : 0;
  const fill = `${((value - sliderMin) / (max - sliderMin)) * 100}%`;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 leading-tight">
          <label htmlFor={id} className="text-[13px] font-medium">
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-0.5 text-[11px] text-muted">{hint}</p>
        </div>
        <div className="num flex h-8 w-28 shrink-0 items-center rounded-[2px] border border-line bg-canvas px-2 text-sm focus-within:border-ink focus-within:bg-paper">
          {unit === "$" && <span aria-hidden className="text-muted">$</span>}
          <input
            id={id}
            aria-describedby={`${id}-hint`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft ?? grouped.format(value)}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => handleType(event.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full min-w-0 bg-transparent text-right font-medium outline-none"
          />
          {unit === "%" && <span aria-hidden className="pl-0.5 text-muted">%</span>}
        </div>
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        aria-valuetext={withUnit(value, unit)}
        min={sliderMin}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(clamp(event.target.valueAsNumber))}
        className="lever-range mt-0.5"
        style={{ "--fill": fill } as CSSProperties}
      />
      <div aria-hidden className="num flex justify-between text-[10px] leading-none text-muted">
        <span>{withUnit(min, unit)}</span>
        <span>{withUnit(max, unit)}</span>
      </div>
    </div>
  );
};
