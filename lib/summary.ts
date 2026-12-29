import { HORIZON_MONTHS, type Analysis, type RatioBand } from "./engine";
import { count, money, unitMoney } from "./format";

export type Summary = { headline: string; body: string; band: RatioBand };

const stay = (months: number) => {
  if (!Number.isFinite(months)) return "never leaves";
  const rounded = Math.max(1, Math.round(months));
  return `stays about ${count(rounded)} ${rounded === 1 ? "month" : "months"}`;
};

/** The whole model in a few sentences, with no finance terms. */
export const getSummary = ({ inputs, ltv, lifespan, ratio, scenarios }: Analysis): Summary => {
  const { insolventMonth, cashFlowPositiveMonth } = scenarios.base;
  const customer = `It spends ${unitMoney(inputs.cac)} to win each customer. That customer pays ${unitMoney(inputs.arpu)} a month and ${stay(lifespan)}, bringing in ${money(ltv)} in total.`;

  if (insolventMonth !== null) {
    return {
      band: "danger",
      headline: `This startup runs out of money in Month ${insolventMonth}.`,
      body: `${customer} But it starts with ${money(inputs.startingCash)} and spends it faster than customers pay it back.`,
    };
  }
  if (ratio < 1) {
    return {
      band: "danger",
      headline: "This startup loses money on every customer.",
      body: `${customer} Its starting cash lasts ${HORIZON_MONTHS} months, but growing only makes the losses bigger.`,
    };
  }
  if (cashFlowPositiveMonth === null) {
    return {
      band: "watch",
      headline: "This startup survives two years, but is still losing money each month.",
      body: `${customer} It needs more income or lower costs before its cash runs out.`,
    };
  }
  const earns =
    cashFlowPositiveMonth === 1
      ? "brings in more than it spends from the first month"
      : `starts bringing in more than it spends in Month ${cashFlowPositiveMonth}`;
  if (ratio < 3) {
    return {
      band: "watch",
      headline: `This startup ${earns}, but its margin is thin.`,
      body: `${customer} Investors usually want to see at least 3 times the cost back.`,
    };
  }
  return {
    band: "healthy",
    headline: `This startup ${earns}.`,
    body: `${customer} Its ${money(inputs.startingCash)} in starting cash is enough to get there.`,
  };
};
