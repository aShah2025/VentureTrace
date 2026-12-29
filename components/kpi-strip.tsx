import type { ReactNode } from "react";
import { X } from "lucide-react";
import { ratioBand, type Analysis, type RatioBand } from "@/lib/engine";
import { compactMoney, money, monthsText, ratioText, signed } from "@/lib/format";
import { TONE } from "./tone";

type KpiStripProps = {
  analysis: Analysis;
  pinned: { name: string; analysis: Analysis } | null;
  onUnpin: () => void;
};

const RATIO_STATUS: Record<RatioBand, string> = {
  healthy: "VC BENCHMARK (3x+)",
  watch: "NEEDS OPTIMIZATION",
  danger: "UNSUSTAINABLE",
};

type DeltaProps = {
  now: number;
  before: number;
  format: (value: number) => string;
  lowerIsBetter?: boolean;
};

const Delta = ({ now, before, format, lowerIsBetter = false }: DeltaProps) => {
  const base = "num inline-block rounded-[2px] border px-1.5 py-0.5 text-[11px]";
  const neutral = `${base} border-line bg-sand text-muted`;
  if (now === before) return <span className={neutral}>No change vs Pinned</span>;
  // A difference against infinity has no size, so show what it was instead.
  if (!Number.isFinite(now) || !Number.isFinite(before)) {
    return <span className={neutral}>Pinned: {format(before)}</span>;
  }
  const change = now - before;
  const isBetter = lowerIsBetter ? change < 0 : change > 0;
  return (
    <span className={`${base} ${TONE[isBetter ? "healthy" : "danger"].pill}`}>
      {signed(change, format)} vs Pinned
    </span>
  );
};

type KpiProps = { label: string; term: string; value: string; delta: ReactNode; children: ReactNode };

const Kpi = ({ label, term, value, delta, children }: KpiProps) => (
  <div className="flex flex-col bg-paper px-4 py-3.5">
    <dt className="text-[13px] leading-snug font-medium">
      {label}
      <span className="block text-[11px] font-normal text-muted">{term}</span>
    </dt>
    <dd className="mt-1 flex flex-col items-start gap-1.5">
      <span className="num text-[26px] leading-tight font-semibold tracking-tight">{value}</span>
      {delta}
      <span className="text-xs text-muted">{children}</span>
    </dd>
  </div>
);

export const KpiStrip = ({ analysis, pinned, onUnpin }: KpiStripProps) => {
  const { ltv, lifespan, ratio, payback, valuation, multiple, month24Arr, scenarios } = analysis;
  const band = ratioBand(ratio);
  const before = pinned?.analysis;
  const isFast = payback <= 12;
  const { insolventMonth } = scenarios.base;

  return (
    <section aria-label="Key metrics">
      {pinned && (
        <div className="flex items-center justify-between gap-3 border border-b-0 border-line bg-sand px-4 py-1.5 text-xs text-muted">
          <span>
            Comparing with your pinned numbers: <strong className="font-semibold text-ink">{pinned.name}</strong>
          </span>
          <button type="button" onClick={onUnpin} className="inline-flex shrink-0 items-center gap-1 py-1 font-medium text-ink hover:underline">
            <X size={13} aria-hidden />
            Unpin
          </button>
        </div>
      )}
      <dl className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="What a customer is worth"
          term="Lifetime value (LTV)"
          value={ltv >= 1e6 ? compactMoney(ltv, 2) : money(ltv)}
          delta={before && <Delta now={ltv} before={before.ltv} format={money} />}
        >
          Stays <span className="num">{monthsText(lifespan)}</span> on average
        </Kpi>
        <Kpi
          label="Money back per $1 spent"
          term="LTV : CAC ratio"
          value={ratioText(ratio)}
          delta={before && <Delta now={ratio} before={before.ratio} format={(v) => `${v.toFixed(2)}x`} />}
        >
          <span className={`num inline-block rounded-[2px] border px-1.5 py-0.5 text-[11px] font-semibold ${TONE[band].pill}`}>
            {RATIO_STATUS[band]}
          </span>
        </Kpi>
        <Kpi
          label="Time to earn back the cost"
          term="CAC payback period"
          value={monthsText(payback)}
          delta={before && <Delta now={payback} before={before.payback} format={monthsText} lowerIsBetter />}
        >
          <span className={`font-medium ${TONE[isFast ? "healthy" : payback <= 18 ? "watch" : "danger"].text}`}>
            {isFast ? "Fast Recovery" : "Slow Capital Recovery"}
          </span>
        </Kpi>
        <Kpi
          label="Possible value in 2 years"
          term="Implied Month 24 valuation"
          value={compactMoney(valuation)}
          delta={before && <Delta now={valuation} before={before.valuation} format={money} />}
        >
          <span className="num">
            at {multiple}x M24 ARR ({compactMoney(month24Arr)})
          </span>
          {insolventMonth !== null && (
            <span className="mt-1 block text-bad-ink">
              Needs new funding by Month <span className="num">{insolventMonth}</span>
            </span>
          )}
        </Kpi>
      </dl>
    </section>
  );
};
