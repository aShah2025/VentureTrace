import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HORIZON_MONTHS, type Analysis, type ScenarioKey, type Simulation } from "@/lib/engine";
import { niceTicks } from "@/lib/chart-scale";
import { axisMoney, count, money } from "@/lib/format";

const SCENARIOS: {
  key: ScenarioKey;
  name: string;
  term: string;
  note: string;
  color: string;
  dash?: string;
}[] = [
  { key: "base", name: "Expected", term: "base case", note: "Your numbers as entered", color: "#18181B" },
  { key: "bull", name: "Better", term: "bull case", note: "20% fewer leave, 15% cheaper to win", color: "#059669", dash: "8 4" },
  { key: "bear", name: "Worse", term: "bear case", note: "40% more leave, 30% costlier to win", color: "#DC2626", dash: "3 3" },
];

const CHART_HEIGHT = 340;
const axisTick = { fontFamily: "var(--font-mono)", fontSize: 11, fill: "#57534E" };

const LineSample = ({ color, dash }: { color: string; dash?: string }) => (
  <svg width="24" height="8" aria-hidden className="shrink-0">
    <line x1="0" y1="4" x2="24" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dash} />
  </svg>
);

type ChartPoint = { month: number } & Record<ScenarioKey, number>;

/** Finds a corner of the zero line where the insolvency label won't sit on a series. */
const zeroLabelPosition = (data: ChartPoint[], range: number) => {
  const labelMonths = 6;
  const labelHeight = range * 0.07;
  const isClear = (points: ChartPoint[], low: number, high: number) =>
    SCENARIOS.every(({ key }) => {
      const values = points.map((point) => point[key]);
      return Math.max(...values) < low || Math.min(...values) > high;
    });
  const left = data.slice(0, labelMonths + 1);
  const right = data.slice(-labelMonths - 1);
  const options = [
    { position: "insideBottomLeft", clear: isClear(left, 0, labelHeight) },
    { position: "insideBottomRight", clear: isClear(right, 0, labelHeight) },
    { position: "insideTopLeft", clear: isClear(left, -labelHeight, 0) },
    { position: "insideTopRight", clear: isClear(right, -labelHeight, 0) },
  ] as const;
  return (options.find((option) => option.clear) ?? options[1]).position;
};

const RunwayTooltip = ({ month, scenarios }: { month: number; scenarios: Analysis["scenarios"] }) => {
  const at = (key: ScenarioKey) => scenarios[key].rows[month];
  // Burn is cash going out, so a month that adds cash has negative burn.
  const burn = (key: ScenarioKey) => -at(key).netCashFlow;
  const measures: { label: string; read: (key: ScenarioKey) => string; tone?: (key: ScenarioKey) => string }[] = [
    { label: "Ending cash", read: (key) => money(at(key).endingCash) },
    { label: "Customers", read: (key) => count(at(key).activeCustomers) },
    { label: "Revenue", read: (key) => money(at(key).revenue) },
    { label: "Net burn", read: (key) => money(burn(key)), tone: (key) => (burn(key) < 0 ? "text-good-ink" : "") },
  ];
  return (
    <div className="num border border-ink bg-paper p-2 max-sm:-ml-14 text-[10px] sm:p-2.5 sm:text-[11px]">
      <table className="border-separate border-spacing-x-1.5 sm:border-spacing-x-2.5">
        <thead>
          <tr>
            <th className="pb-1 text-left font-semibold">Month {month}</th>
            {SCENARIOS.map(({ key, name, color, dash }) => (
              <th key={key} className="pb-1 font-semibold">
                <span className="flex items-center justify-end gap-1">
                  <LineSample color={color} dash={dash} />
                  {name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {measures.map(({ label, read, tone }) => (
            <tr key={label}>
              <th className="text-left font-normal text-muted">{label}</th>
              {SCENARIOS.map(({ key }) => (
                <td key={key} className={`text-right ${tone?.(key) ?? ""}`}>{read(key)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const runwayStatus = ({ insolventMonth, cashFlowPositiveMonth }: Simulation) => {
  if (insolventMonth !== null) {
    return { text: `Runs out of cash in Month ${insolventMonth}`, tone: "text-bad-ink" };
  }
  if (cashFlowPositiveMonth !== null) {
    return {
      text: `Survives ${HORIZON_MONTHS} Mos • Cash-Flow Positive in Month ${cashFlowPositiveMonth}`,
      tone: "text-good-ink",
    };
  }
  return { text: `Survives ${HORIZON_MONTHS} Mos • Not yet cash-flow positive`, tone: "text-warn-ink" };
};

const MonthlyTable = ({ scenarios }: Pick<Analysis, "scenarios">) => (
  <details className="mt-4 border border-line">
    <summary className="px-4 py-2.5 text-sm font-medium hover:bg-sand">Monthly figures</summary>
    <div className="overflow-x-auto border-t border-line" tabIndex={0} role="region" aria-label="Monthly figures table">
      <table className="num w-full text-right text-[11px] whitespace-nowrap">
        <thead className="bg-sand text-muted">
          <tr>
            {["Month", "New", "Churned", "Active", "Revenue", "CAC spend", "Net cash flow", "Expected cash", "Better cash", "Worse cash"].map((heading) => (
              <th key={heading} scope="col" className="px-3 py-2 font-medium">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {scenarios.base.rows.map((row) => {
            const cash = SCENARIOS.map(({ key }) => ({ key, value: scenarios[key].rows[row.month].endingCash }));
            return (
              <tr key={row.month} className="border-t border-line hover:bg-sand">
                <th scope="row" className="px-3 py-1.5 font-medium">{row.month}</th>
                <td className="px-3">{count(row.newCustomers)}</td>
                <td className="px-3">{count(row.churnedCustomers)}</td>
                <td className="px-3">{count(row.activeCustomers)}</td>
                <td className="px-3">{money(row.revenue)}</td>
                <td className="px-3">{money(row.acquisitionSpend)}</td>
                <td className="px-3">{money(row.netCashFlow)}</td>
                {cash.map(({ key, value }) => (
                  <td key={key} className={`px-3 ${value <= 0 ? "text-bad-ink" : ""}`}>{money(value)}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </details>
);

export const RunwayTab = ({ analysis: { scenarios } }: { analysis: Analysis }) => {
  const data = scenarios.base.rows.map(({ month }) => ({
    month,
    base: scenarios.base.rows[month].endingCash,
    bull: scenarios.bull.rows[month].endingCash,
    bear: scenarios.bear.rows[month].endingCash,
  }));
  const values = data.flatMap(({ base, bull, bear }) => [base, bull, bear]);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  // Keep a strip below zero even when cash never gets there, so the insolvency
  // line reads as a line and not as the axis.
  const floor = Math.min(ticks[0], -(ticks[1] - ticks[0]) / 3);

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="font-serif text-2xl font-medium">Money in the bank, month by month</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {SCENARIOS.map(({ key, name, color, dash }) => (
            <li key={key} className="flex items-center gap-1.5">
              <LineSample color={color} dash={dash} />
              {name}
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-1.5 max-w-prose text-sm text-muted">
        If a line drops below the red zero line, the startup has run out of money. The dashed lines show
        what happens if things go better or worse than you expect.
      </p>

      <div className="mt-3" role="group" aria-label="Line chart of ending cash for the base, bull and bear cases, Month 0 to Month 24">
        <ResponsiveContainer width="100%" height={CHART_HEIGHT} initialDimension={{ width: 760, height: CHART_HEIGHT }}>
          <LineChart data={data} margin={{ top: 12, right: 12, bottom: 18, left: 0 }}>
            <CartesianGrid stroke="#E5E0D8" vertical={false} />
            <ReferenceArea y1={floor} y2={0} fill="#FEF2F2" fillOpacity={0.8} />
            <XAxis
              dataKey="month"
              type="number"
              domain={[0, HORIZON_MONTHS]}
              ticks={[0, 3, 6, 9, 12, 15, 18, 21, 24]}
              tick={axisTick}
              tickLine={false}
              axisLine={{ stroke: "#E5E0D8" }}
              label={{ value: "Month", position: "insideBottom", offset: -12, fontSize: 11, fill: "#57534E" }}
            />
            <YAxis
              domain={[floor, ticks[ticks.length - 1]]}
              ticks={ticks}
              tickFormatter={axisMoney}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: "#57534E", strokeWidth: 1 }}
              wrapperStyle={{ zIndex: 10 }}
              content={({ active, label }) =>
                active && label !== undefined ? (
                  <RunwayTooltip month={Number(label)} scenarios={scenarios} />
                ) : null
              }
            />
            <ReferenceLine
              y={0}
              stroke="#DC2626"
              strokeWidth={1.5}
              label={{
                value: "ZERO CASH / INSOLVENCY",
                position: zeroLabelPosition(data, ticks[ticks.length - 1] - floor),
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                fontWeight: 600,
                fill: "#B91C1C",
              }}
            />
            {/* Base is drawn last so it stays on top where lines cross. */}
            {[...SCENARIOS].reverse().map(({ key, name, color, dash }) => (
              <Line
                key={key}
                dataKey={key}
                name={name}
                type="linear"
                stroke={color}
                strokeWidth={key === "base" ? 2.5 : 2}
                strokeDasharray={dash}
                dot={false}
                activeDot={{ r: 4, fill: color, stroke: "#FFFFFF", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-3">
        {SCENARIOS.map(({ key, name, term, note, color, dash }) => {
          const simulation = scenarios[key];
          const final = simulation.rows[HORIZON_MONTHS];
          const status = runwayStatus(simulation);
          return (
            <section key={key} className="bg-paper px-4 py-3" aria-label={`${name} case summary`}>
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <LineSample color={color} dash={dash} />
                {name}
                <span className="text-xs font-normal text-muted">({term})</span>
              </h3>
              <p className="mt-0.5 text-xs text-muted tabular-nums">{note}</p>
              <p className={`num mt-2 text-xs leading-snug font-semibold sm:min-h-[3.2em] ${status.tone}`}>{status.text}</p>
              <dl className="mt-2 flex flex-col gap-1 text-xs">
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-muted">Month 24 cash</dt>
                  <dd className={`num font-medium ${final.endingCash < 0 ? "text-bad-ink" : ""}`}>{money(final.endingCash)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-muted">Month 24 customers</dt>
                  <dd className="num font-medium">{count(final.activeCustomers)}</dd>
                </div>
              </dl>
            </section>
          );
        })}
      </div>

      <MonthlyTable scenarios={scenarios} />
    </>
  );
};
