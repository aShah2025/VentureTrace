import {
  HORIZON_MONTHS,
  ratioBand,
  simulate,
  type Analysis,
  type Inputs,
  type RatioBand,
  type Simulation,
} from "./engine";
import { count, money, percent, ratioText, unitMoney } from "./format";

const monthsText = (months: number) =>
  Number.isFinite(months) ? `${months.toFixed(1)} months` : "an unlimited time";

export type Verdict = { label: string; band: RatioBand; reason: string };

/**
 * Checked in order: strong, then pass, then watchlist. A company that runs out
 * of cash or sits below 1.8x is always a pass, however fast it grows.
 */
export const getVerdict = ({ ratio, payback, scenarios }: Analysis): Verdict => {
  const { insolventMonth } = scenarios.base;
  if (ratio >= 3 && payback <= 12 && insolventMonth === null) {
    return {
      label: "STRONG INVEST",
      band: "healthy",
      reason: "Clears the 3x benchmark, recovers CAC within a year and stays funded for 24 months.",
    };
  }
  if (insolventMonth !== null) {
    return {
      label: "PASS",
      band: "danger",
      reason: `The base case runs out of cash in Month ${insolventMonth}, before the business can fund itself.`,
    };
  }
  if (ratio < 1.8) {
    return {
      label: "PASS",
      band: "danger",
      reason: `LTV:CAC of ${ratioText(ratio)} is below the 1.8x floor for further diligence.`,
    };
  }
  return {
    label: "WATCHLIST / DILIGENCE",
    band: "watch",
    reason:
      payback > 12
        ? `The company stays funded, but takes ${monthsText(payback)} to recover CAC.`
        : `The company stays funded, but LTV:CAC of ${ratioText(ratio)} is short of the 3x benchmark.`,
  };
};

export type Fix = {
  title: string;
  /** Extra Month 24 cash compared with the base case. */
  gain: number;
  result: Simulation;
};

/**
 * Improves each operating lever by the same 10% and ranks them by Month 24 cash.
 * Price is left out: the model has no view on how customers react to an increase.
 */
export const rankFixes = ({ inputs, scenarios }: Analysis): Fix[] => {
  const baseCash = scenarios.base.rows[HORIZON_MONTHS].endingCash;
  const candidates: { title: string; change: Partial<Inputs> }[] = [
    {
      title: `cutting monthly churn from ${percent(inputs.churn, 2)} to ${percent(inputs.churn * 0.9, 2)}`,
      change: { churn: inputs.churn * 0.9 },
    },
    {
      title: `lowering CAC from ${unitMoney(inputs.cac)} to ${unitMoney(inputs.cac * 0.9)}`,
      change: { cac: inputs.cac * 0.9 },
    },
    {
      title: `trimming fixed burn from ${money(inputs.fixedBurn)} to ${unitMoney(inputs.fixedBurn * 0.9)} a month`,
      change: { fixedBurn: inputs.fixedBurn * 0.9 },
    },
  ];
  return candidates
    .map(({ title, change }) => {
      const result = simulate({ ...inputs, ...change });
      return { title, result, gain: result.rows[HORIZON_MONTHS].endingCash - baseCash };
    })
    .sort((a, b) => b.gain - a.gain);
};

const thesis = ({ ratio, ltv, lifespan, inputs }: Analysis) => {
  const facts = `Each customer stays ${monthsText(lifespan)} on average and is worth ${money(ltv)} over that time, against ${money(inputs.cac)} to acquire.`;
  if (!Number.isFinite(ratio)) {
    return `${facts} With no acquisition cost, LTV:CAC is unbounded. Test whether that holds once organic channels saturate.`;
  }
  const reading = {
    healthy: "That clears the 3x venture benchmark, so new spend on growth creates value.",
    watch: "That covers acquisition cost but falls short of the 3x venture benchmark, leaving little margin for overhead.",
    danger: "That is too thin to scale: growing faster would mostly consume capital.",
  }[ratioBand(ratio)];
  return `${facts} LTV:CAC is ${ratioText(ratio)}. ${reading}`;
};

const runway = ({ payback, scenarios }: Analysis) => {
  const { insolventMonth, cashFlowPositiveMonth, rows } = scenarios.base;
  const recovery = `CAC is recovered in ${monthsText(payback)}, ${payback <= 12 ? "inside" : "outside"} the 12-month target.`;
  if (insolventMonth !== null) {
    const lowest = Math.min(...rows.map((row) => row.endingCash));
    const later =
      cashFlowPositiveMonth === null
        ? `Cash flow is still negative in Month ${HORIZON_MONTHS}`
        : `Cash flow turns positive in Month ${cashFlowPositiveMonth}`;
    return `${recovery} The base case reaches zero cash in Month ${insolventMonth}. ${later}, and the shortfall reaches ${money(Math.abs(lowest))} within the 24 months.`;
  }
  const ending = money(rows[HORIZON_MONTHS].endingCash);
  return cashFlowPositiveMonth === null
    ? `${recovery} The base case stays funded for 24 months and ends with ${ending}, but has not reached sustained positive cash flow.`
    : `${recovery} The base case breaks even on cash flow in Month ${cashFlowPositiveMonth}, never reaches zero cash, and ends Month 24 with ${ending}.`;
};

const risk = (analysis: Analysis) => {
  const { inputs, scenarios, ratio, payback } = analysis;
  const { base, bear } = scenarios;
  const [best, next] = rankFixes(analysis);

  let primary: string;
  if (base.insolventMonth !== null) {
    primary = `Running out of money is the primary risk, with zero cash in Month ${base.insolventMonth}.`;
  } else if (ratio < 3) {
    primary = `Weak unit economics are the primary risk at ${percent(inputs.churn)} monthly churn.`;
  } else if (payback > 12) {
    primary = `Slow capital recovery is the primary risk, with ${monthsText(payback)} to earn back each customer.`;
  } else if (bear.insolventMonth !== null) {
    primary = `A downturn is the primary risk: the bear case runs out of cash in Month ${bear.insolventMonth}.`;
  } else {
    primary = `Growth assumptions are the primary risk. The plan holds in the bear case, but it depends on adding ${count(base.rows[HORIZON_MONTHS].newCustomers)} customers in Month 24.`;
  }

  if (best.gain <= 0) return `${primary} No 10% operating improvement raises Month 24 cash.`;
  const rescue =
    base.insolventMonth === null
      ? ""
      : best.result.insolventMonth === null
        ? " That alone keeps the company funded for 24 months."
        : " That alone does not prevent the shortfall, so the plan also needs more capital or slower spending.";
  return `${primary} Of three equal 10% improvements, ${best.title} helps most, adding ${money(best.gain)} to Month 24 cash.${rescue} The runner-up is ${next.title}, worth ${money(next.gain)}.`;
};

export const getMemoPoints = (analysis: Analysis) => [
  { title: "Unit economics thesis", body: thesis(analysis) },
  { title: "Capital efficiency and runway", body: runway(analysis) },
  { title: "Primary risk and recommendation", body: risk(analysis) },
];
