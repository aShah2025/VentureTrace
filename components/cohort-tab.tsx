import { COHORT_SIZE, simulateCohort, type CohortMonth, type Inputs } from "@/lib/engine";
import { money } from "@/lib/format";

const ROWS: { label: string; read: (month: CohortMonth) => string }[] = [
  { label: "Customers still here", read: (m) => m.remaining.toFixed(1) },
  { label: "Paid this month", read: (m) => money(m.revenue) },
  { label: "Paid so far", read: (m) => money(m.cumulativeRevenue) },
];

const profitCellClass = (month: number, paybackMonth: number | null) => {
  if (paybackMonth === null || month < paybackMonth) return "bg-bad-tint text-bad-ink";
  if (month === paybackMonth) {
    return "bg-good-tint font-bold text-good-ink outline-2 -outline-offset-2 outline-good";
  }
  return "bg-good-tint text-good-ink";
};

const labelCell =
  "sticky left-0 z-10 w-30 min-w-30 border-r border-line px-3 py-2.5 text-left font-sans text-xs font-medium whitespace-normal";

export const CohortTab = ({ inputs }: { inputs: Inputs }) => {
  const { months, acquisitionCost, paybackMonth } = simulateCohort(inputs);
  return (
    <>
      <h2 className="font-serif text-2xl font-medium">
        What happens to <span className="num text-[0.85em]">{COHORT_SIZE}</span> new customers over a year
      </h2>
      <p className="mt-1.5 max-w-prose text-sm text-muted">
        Some leave every month, and the rest keep paying. Winning them costs <span className="num text-ink">{money(acquisitionCost)}</span> up front.{" "}
        {paybackMonth === null ? (
          <>
            They do not earn that back within 12 months and finish{" "}
            <span className="num text-bad-ink">{money(-months[months.length - 1].netProfit)}</span> short.
          </>
        ) : (
          <>
            They earn it back in <span className="num text-good-ink">Month {paybackMonth}</span>, after churn.
          </>
        )}
      </p>

      <div className="mt-4 overflow-x-auto border border-line" tabIndex={0} role="region" aria-label="Cohort retention and payback matrix">
        <table className="num w-full text-right text-[11px] whitespace-nowrap">
          <thead>
            <tr className="text-muted">
              <th scope="col" className={`${labelCell} bg-sand`}>Month</th>
              {months.map(({ month }) => (
                <th key={month} scope="col" className="bg-sand px-1.5 py-2 font-medium">M{month}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ label, read }) => (
              <tr key={label} className="border-t border-line">
                <th scope="row" className={`${labelCell} bg-paper`}>{label}</th>
                {months.map((month) => (
                  <td key={month.month} className="px-1.5 py-2.5">{read(month)}</td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-line">
              <th scope="row" className={`${labelCell} bg-paper`}>Profit after cost to win them</th>
              {months.map(({ month, netProfit }) => (
                <td key={month} className={`px-1.5 py-2.5 align-top ${profitCellClass(month, paybackMonth)}`}>
                  {money(netProfit)}
                  {month === paybackMonth && (
                    <span className="mt-1 ml-auto block w-fit rounded-[2px] bg-good-ink px-1 py-0.5 text-[9px] leading-none font-bold text-paper">
                      PAYBACK
                    </span>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 max-w-prose text-xs leading-relaxed text-muted">
        Red means the startup is still out of pocket. Green means it is ahead. This can land later than the
        payback time above, which ignores customers who leave along the way.
      </p>
    </>
  );
};
