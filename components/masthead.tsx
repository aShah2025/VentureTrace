import { Pin, RotateCcw } from "lucide-react";

type MastheadProps = {
  isPinned: boolean;
  canReset: boolean;
  onPin: () => void;
  onReset: () => void;
};

const buttonClass =
  "inline-flex h-9 items-center gap-2 rounded-[3px] border px-3 text-sm font-medium transition-colors";

export const Masthead = ({ isPinned, canReset, onPin, onReset }: MastheadProps) => (
  <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink py-4">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <h1 className="font-serif text-4xl leading-none font-medium tracking-tight">VentureTrace</h1>
      <span className="num rounded-[2px] border border-line bg-paper px-2 py-1 text-[11px] text-muted">
        UNIT ECONOMICS &amp; RUNWAY ENGINE v1.0
      </span>
    </div>
    <div className="flex gap-2">
      <button
        type="button"
        onClick={onPin}
        title={isPinned ? "Replace the pinned numbers with the current ones" : "Remember these numbers, then change things to see the difference"}
        className={`${buttonClass} border-ink bg-ink text-paper hover:bg-ink/85`}
      >
        <Pin size={14} aria-hidden />
        Pin to compare
      </button>
      <button
        type="button"
        onClick={onReset}
        disabled={!canReset}
        title="Go back to this example's original numbers"
        className={`${buttonClass} border-line bg-paper hover:bg-sand disabled:text-muted disabled:opacity-60 disabled:hover:bg-paper`}
      >
        <RotateCcw size={14} aria-hidden />
        Reset
      </button>
    </div>
  </header>
);
