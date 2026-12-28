const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const withSign = (value: number, body: string) => (value < 0 ? `-${body}` : body);

/** 1234.6 -> "1,235" */
export const count = (value: number) => whole.format(Math.round(value) || 0);

/** Exact dollars: -1234.6 -> "-$1,235" */
export const money = (value: number) => {
  if (!Number.isFinite(value)) return "∞";
  const rounded = Math.round(value) || 0;
  return withSign(rounded, `$${whole.format(Math.abs(rounded))}`);
};

const UNITS = [
  { size: 1e12, suffix: "T" },
  { size: 1e9, suffix: "B" },
  { size: 1e6, suffix: "M" },
  { size: 1e3, suffix: "K" },
];

/** Short dollars: 4_520_000 -> "$4.5M" */
export const compactMoney = (value: number, digits = 1) => {
  const size = Math.abs(value);
  // Pick the unit after rounding, so 999,999 reads $1.0M and not $1000.0K.
  const unit = UNITS.find(
    (u) => Number((size / u.size).toFixed(digits)) >= 1,
  );
  if (!unit) return money(value);
  return withSign(value, `$${(size / unit.size).toFixed(digits)}${unit.suffix}`);
};

/** Axis ticks: like compactMoney, without trailing zeros. */
export const axisMoney = (value: number) =>
  compactMoney(value, 2).replace(/\.?0+(?=[KMBT]$)/, "");

const RATIO_THRESHOLDS = [1.5, 1.8, 3];

export const ratioText = (ratio: number) => {
  if (!Number.isFinite(ratio)) return "∞";
  if (ratio >= 1_000) return ">999x";
  const rounded = Number(ratio.toFixed(2));
  // 2.997x must not display as 3.00x while its badge says it missed 3x.
  const crosses = RATIO_THRESHOLDS.some((t) => ratio < t && rounded >= t);
  return `${(crosses ? rounded - 0.01 : rounded).toFixed(2)}x`;
};

/** Dollars, with cents only when there are any: 16.2 -> "$16.20" */
export const unitMoney = (value: number) =>
  Math.abs(value - Math.round(value)) < 0.005 ? money(value) : `$${value.toFixed(2)}`;

export const monthsText = (months: number) =>
  Number.isFinite(months) ? `${months.toFixed(1)} mos` : "∞";

/** Trims float noise: 2.5 -> "2.5%", 12 -> "12.0%" */
export const percent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;

export const signed = (value: number, format: (v: number) => string) =>
  value > 0 ? `+${format(value)}` : format(value);
