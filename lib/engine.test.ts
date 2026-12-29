import { describe, expect, it } from "vitest";
import {
  analyze,
  lifetimeValue,
  ltvToCac,
  paybackMonths,
  ratioBand,
  scenarioInputs,
  sensitivityMatrix,
  simulate,
  simulateCohort,
  valuationMultiple,
  type Inputs,
} from "./engine";
import { niceTicks } from "./chart-scale";
import { axisMoney, compactMoney, money, ratioText, signed, unitMoney } from "./format";
import { getMemoPoints, getVerdict, rankFixes } from "./memo";
import { getSummary } from "./summary";
import { LEVER_GROUPS, PRESETS } from "./presets";

const b2b = PRESETS[0].inputs;
const flat: Inputs = { arpu: 100, cac: 0, churn: 10, newCustomers: 10, growth: 0, startingCash: 10_000, fixedBurn: 0 };

describe("unit economics", () => {
  it("matches the published formulas", () => {
    expect(lifetimeValue(99, 2.5)).toBeCloseTo(3960);
    expect(ltvToCac(99, 2.5, 280)).toBeCloseTo(14.142857);
    expect(paybackMonths(99, 280)).toBeCloseTo(2.828283);
  });
  it("handles zero CAC and zero churn", () => {
    expect(ltvToCac(99, 2.5, 0)).toBe(Infinity);
    expect(lifetimeValue(99, 0)).toBe(Infinity);
    expect(ratioText(Infinity)).toBe("∞");
  });
  it("bands ratios at 1.5x and 3x", () => {
    expect([1.49, 1.5, 2.99, 3].map(ratioBand)).toEqual(["danger", "watch", "watch", "healthy"]);
  });
  it("picks valuation multiples", () => {
    expect(valuationMultiple(3, 5)).toBe(10);
    expect(valuationMultiple(3, 5.1)).toBe(6);
    expect(valuationMultiple(1.5, 2)).toBe(6);
    expect(valuationMultiple(1.49, 2)).toBe(3);
  });
});

describe("24-month simulation", () => {
  it("matches hand-worked months for the B2B preset", () => {
    const { rows } = simulate(b2b);
    expect(rows).toHaveLength(25);
    expect(rows[0].endingCash).toBe(400_000);
    expect(rows[1]).toMatchObject({ newCustomers: 40, churnedCustomers: 0, activeCustomers: 40, revenue: 3_960, acquisitionSpend: 11_200, netCashFlow: -32_240, endingCash: 367_760 });
    expect(rows[2]).toMatchObject({ newCustomers: 45, churnedCustomers: 1, activeCustomers: 84, revenue: 8_316, acquisitionSpend: 12_600, netCashFlow: -29_284, endingCash: 338_476 });
  });
  it("applies the bull and bear shocks", () => {
    const { bull, bear } = scenarioInputs(b2b);
    expect(bull.churn).toBeCloseTo(2);
    expect(bull.cac).toBeCloseTo(238);
    expect(bear.churn).toBeCloseTo(3.5);
    expect(bear.cac).toBeCloseTo(364);
  });
  it("finds the zero-cash month", () => {
    const sim = simulate({ ...flat, arpu: 1, fixedBurn: 2_500 });
    expect(sim.insolventMonth).toBe(5);
    expect(sim.cashFlowPositiveMonth).toBeNull();
  });
  it("only counts cash-flow positive months that last", () => {
    // Positive at first, then growth in acquisition spend overtakes revenue.
    const sim = simulate({ arpu: 10, cac: 9, churn: 30, newCustomers: 100, growth: 40, startingCash: 1e6, fixedBurn: 0 });
    expect(sim.rows[1].netCashFlow).toBeGreaterThan(0);
    for (const row of sim.rows.slice(sim.cashFlowPositiveMonth ?? 25)) {
      expect(row.netCashFlow).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("cohort", () => {
  it("decays, accumulates and finds payback", () => {
    const { months, paybackMonth } = simulateCohort({ arpu: 10, cac: 25, churn: 10 });
    expect(months).toHaveLength(12);
    expect(months[2].remaining).toBeCloseTo(81);
    expect(months.slice(0, 3).map((m) => Math.round(m.netProfit))).toEqual([-1500, -600, 210]);
    expect(paybackMonth).toBe(3);
  });
  it("reports no payback when CAC is out of reach, and Month 1 when it is free", () => {
    expect(simulateCohort({ arpu: 1, cac: 2_000, churn: 5 }).paybackMonth).toBeNull();
    expect(simulateCohort({ arpu: 1, cac: 0, churn: 5 }).paybackMonth).toBe(1);
  });
});

describe("sensitivity", () => {
  it("is centred on the live ratio and worsens down and right", () => {
    const m = sensitivityMatrix(b2b);
    expect(m[2][2]).toBeCloseTo(analyze(b2b).ratio);
    expect(m[0][0]).toBeCloseTo(analyze(b2b).ratio / 0.64);
    expect(m[4][2]).toBeLessThan(m[2][2]);
    expect(m[2][4]).toBeLessThan(m[2][2]);
  });
});

describe("verdict", () => {
  const strong = analyze({ ...flat, cac: 100, startingCash: 100_000 });
  it("covers all three outcomes", () => {
    expect(getVerdict(strong).label).toBe("STRONG INVEST");
    expect(getVerdict({ ...strong, ratio: 2 }).label).toBe("WATCHLIST / DILIGENCE");
    expect(getVerdict({ ...strong, payback: 13 }).label).toBe("WATCHLIST / DILIGENCE");
    expect(getVerdict({ ...strong, ratio: 1.79 }).label).toBe("PASS");
  });
  it("passes on an insolvent company even with a high ratio", () => {
    const broke = analyze({ ...b2b, startingCash: 10_000 });
    expect(broke.ratio).toBeGreaterThan(3);
    expect(getVerdict(broke).label).toBe("PASS");
  });
});

describe("every corner of the input ranges", () => {
  const specs = LEVER_GROUPS.flatMap((g) => g.levers);
  it("produces no NaN and complete memo text", () => {
    for (let mask = 0; mask < 2 ** specs.length; mask++) {
      const inputs = Object.fromEntries(specs.map((s, i) => [s.key, mask & (1 << i) ? s.max : s.min])) as Inputs;
      const a = analyze(inputs);
      const text = getMemoPoints(a).map((p) => p.body).join(" ") + Object.values(getSummary(a)).join(" ");
      expect(text).not.toMatch(/NaN|undefined|null|Infinity/);
      expect(a.scenarios.bear.rows.every((r) => Number.isFinite(r.endingCash) && r.activeCustomers >= 0)).toBe(true);
      expect(rankFixes(a)).toHaveLength(3);
    }
  });
});

describe("plain-English summary", () => {
  it("leads with what happens to each kind of company", () => {
    expect(getSummary(analyze(b2b)).headline).toBe("This startup starts bringing in more than it spends in Month 9.");
    expect(getSummary(analyze(PRESETS[2].inputs)).headline).toBe("This startup runs out of money in Month 5.");
    const losing = analyze({ ...flat, arpu: 10, cac: 200, startingCash: 1e6 });
    expect(getSummary(losing)).toMatchObject({ band: "danger", headline: "This startup loses money on every customer." });
  });
});

describe("presets", () => {
  it.each(PRESETS)("$name sits inside every lever range", ({ inputs }) => {
    for (const { key, min, max } of LEVER_GROUPS.flatMap((g) => g.levers)) {
      expect(inputs[key]).toBeGreaterThanOrEqual(min);
      expect(inputs[key]).toBeLessThanOrEqual(max);
    }
  });
});

describe("formatting", () => {
  it("formats money, ratios and deltas", () => {
    expect(money(-0.2)).toBe("$0");
    expect(money(-1234.6)).toBe("-$1,235");
    expect(compactMoney(999_999)).toBe("$1.0M");
    expect(compactMoney(4_520_000)).toBe("$4.5M");
    expect(axisMoney(200_000)).toBe("$200K");
    expect(axisMoney(-1_250_000)).toBe("-$1.25M");
    expect(ratioText(5 / 3)).toBe("1.67x");
    expect(ratioText(2.997)).toBe("2.99x");
    expect(ratioText(3)).toBe("3.00x");
    expect(unitMoney(16.2)).toBe("$16.20");
    expect(unitMoney(28)).toBe("$28");
    expect(signed(240_000, money)).toBe("+$240,000");
  });
  it("always puts zero on the axis", () => {
    expect(niceTicks(-120_000, 400_000)).toContain(0);
    expect(niceTicks(50_000, 400_000)[0]).toBe(0);
    expect(niceTicks(0, 0)).toContain(0);
  });
});
