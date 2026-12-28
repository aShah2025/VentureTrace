/** Pure financial model. No React, no formatting: everything the UI shows is derived here. */

export type Inputs = {
  /** Monthly price per customer, in dollars. */
  arpu: number;
  /** Cost to acquire one customer, in dollars. */
  cac: number;
  /** Monthly logo churn, as a percentage (2.5 means 2.5%). */
  churn: number;
  /** New customers acquired in Month 1. */
  newCustomers: number;
  /** Month-over-month growth in new customers, as a percentage. */
  growth: number;
  startingCash: number;
  fixedBurn: number;
};

export type MonthRow = {
  month: number;
  newCustomers: number;
  churnedCustomers: number;
  activeCustomers: number;
  revenue: number;
  acquisitionSpend: number;
  netCashFlow: number;
  endingCash: number;
};

export type ScenarioKey = "base" | "bull" | "bear";

export type Simulation = {
  rows: MonthRow[];
  /** First month that ends with no cash left, or null if cash lasts 24 months. */
  insolventMonth: number | null;
  /** First month from which net cash flow stays at or above zero through Month 24. */
  cashFlowPositiveMonth: number | null;
};

export const HORIZON_MONTHS = 24;
export const COHORT_MONTHS = 12;
export const COHORT_SIZE = 100;

/* ---------- Unit economics ---------- */

export const lifespanMonths = (churn: number) =>
  churn > 0 ? 1 / (churn / 100) : Infinity;

export const lifetimeValue = (arpu: number, churn: number) =>
  churn > 0 ? arpu / (churn / 100) : Infinity;

export const ltvToCac = (arpu: number, churn: number, cac: number) =>
  cac > 0 ? lifetimeValue(arpu, churn) / cac : Infinity;

export const paybackMonths = (arpu: number, cac: number) =>
  arpu > 0 ? cac / arpu : Infinity;

export type RatioBand = "healthy" | "watch" | "danger";

export const ratioBand = (ratio: number): RatioBand => {
  if (ratio >= 3) return "healthy";
  if (ratio >= 1.5) return "watch";
  return "danger";
};

export const valuationMultiple = (ratio: number, churn: number) => {
  if (ratio >= 3 && churn <= 5) return 10;
  if (ratio >= 1.5) return 6;
  return 3;
};

/* ---------- 24-month simulation ---------- */

export const scenarioInputs = (inputs: Inputs): Record<ScenarioKey, Inputs> => ({
  base: inputs,
  bull: { ...inputs, churn: inputs.churn * 0.8, cac: inputs.cac * 0.85 },
  bear: { ...inputs, churn: inputs.churn * 1.4, cac: inputs.cac * 1.3 },
});

export const simulate = (inputs: Inputs): Simulation => {
  const rows: MonthRow[] = [
    {
      month: 0,
      newCustomers: 0,
      churnedCustomers: 0,
      activeCustomers: 0,
      revenue: 0,
      acquisitionSpend: 0,
      netCashFlow: 0,
      endingCash: inputs.startingCash,
    },
  ];

  for (let month = 1; month <= HORIZON_MONTHS; month++) {
    const previous = rows[month - 1];
    const newCustomers = Math.round(
      inputs.newCustomers * Math.pow(1 + inputs.growth / 100, month - 1),
    );
    const churnedCustomers = Math.round(
      previous.activeCustomers * (inputs.churn / 100),
    );
    const activeCustomers =
      previous.activeCustomers + newCustomers - churnedCustomers;
    const revenue = activeCustomers * inputs.arpu;
    const acquisitionSpend = newCustomers * inputs.cac;
    const netCashFlow = revenue - acquisitionSpend - inputs.fixedBurn;
    rows.push({
      month,
      newCustomers,
      churnedCustomers,
      activeCustomers,
      revenue,
      acquisitionSpend,
      netCashFlow,
      endingCash: previous.endingCash + netCashFlow,
    });
  }

  let cashFlowPositiveMonth: number | null = null;
  for (let month = HORIZON_MONTHS; month >= 1; month--) {
    if (rows[month].netCashFlow < 0) break;
    cashFlowPositiveMonth = month;
  }

  return {
    rows,
    insolventMonth: rows.find((row) => row.endingCash <= 0)?.month ?? null,
    cashFlowPositiveMonth,
  };
};

/* ---------- Cohort ---------- */

export type CohortMonth = {
  month: number;
  remaining: number;
  revenue: number;
  cumulativeRevenue: number;
  netProfit: number;
};

export type Cohort = {
  months: CohortMonth[];
  acquisitionCost: number;
  /** First month where cumulative revenue covers the cohort's CAC, or null. */
  paybackMonth: number | null;
};

export const simulateCohort = (
  inputs: Pick<Inputs, "arpu" | "cac" | "churn">,
): Cohort => {
  const acquisitionCost = COHORT_SIZE * inputs.cac;
  let cumulativeRevenue = 0;
  const months = Array.from({ length: COHORT_MONTHS }, (_, index) => {
    const remaining = COHORT_SIZE * Math.pow(1 - inputs.churn / 100, index);
    const revenue = remaining * inputs.arpu;
    cumulativeRevenue += revenue;
    return {
      month: index + 1,
      remaining,
      revenue,
      cumulativeRevenue,
      netProfit: cumulativeRevenue - acquisitionCost,
    };
  });
  return {
    months,
    acquisitionCost,
    paybackMonth: months.find((m) => m.netProfit >= 0)?.month ?? null,
  };
};

/* ---------- Sensitivity ---------- */

export const SENSITIVITY_SHIFTS = [-20, -10, 0, 10, 20] as const;

/** Rows are churn shifts, columns are CAC shifts (both relative, in percent). */
export const sensitivityMatrix = ({
  arpu,
  cac,
  churn,
}: Pick<Inputs, "arpu" | "cac" | "churn">) =>
  SENSITIVITY_SHIFTS.map((churnShift) =>
    SENSITIVITY_SHIFTS.map((cacShift) =>
      ltvToCac(arpu, churn * (1 + churnShift / 100), cac * (1 + cacShift / 100)),
    ),
  );

/* ---------- Everything together ---------- */

export type Analysis = {
  inputs: Inputs;
  lifespan: number;
  ltv: number;
  ratio: number;
  payback: number;
  month24Arr: number;
  multiple: number;
  valuation: number;
  scenarios: Record<ScenarioKey, Simulation>;
};

export const analyze = (inputs: Inputs): Analysis => {
  const scenarios = scenarioInputs(inputs);
  const base = simulate(scenarios.base);
  const ratio = ltvToCac(inputs.arpu, inputs.churn, inputs.cac);
  const month24Arr =
    base.rows[HORIZON_MONTHS].activeCustomers * inputs.arpu * 12;
  const multiple = valuationMultiple(ratio, inputs.churn);
  return {
    inputs,
    lifespan: lifespanMonths(inputs.churn),
    ltv: lifetimeValue(inputs.arpu, inputs.churn),
    ratio,
    payback: paybackMonths(inputs.arpu, inputs.cac),
    month24Arr,
    multiple,
    valuation: month24Arr * multiple,
    scenarios: {
      base,
      bull: simulate(scenarios.bull),
      bear: simulate(scenarios.bear),
    },
  };
};
