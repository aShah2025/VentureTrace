import { ChevronDown } from "lucide-react";

const EQUATIONS = [
  {
    title: "Lifetime value (LTV)",
    formula: "ARPU / (churn rate / 100)",
    body: "The revenue one customer brings in before leaving. At 2.5% monthly churn the average customer stays 40 months. This uses revenue, not gross margin, so it reads higher than a margin-adjusted LTV.",
  },
  {
    title: "LTV:CAC",
    formula: "LTV / CAC",
    body: "How many dollars come back for each dollar spent winning a customer. Below 1.5x is unsustainable, 1.5x to 2.99x needs work, and 3x or more meets the usual venture benchmark. With no acquisition cost it shows ∞.",
  },
  {
    title: "Payback period",
    formula: "CAC / ARPU",
    body: "Months of revenue needed to recover the cost of one customer. Twelve months or less counts as fast. The cohort matrix also subtracts churned customers, so its payback month can be later.",
  },
  {
    title: "Net cash flow",
    formula: "(active customers × ARPU) - (new customers × CAC) - fixed burn",
    body: "Calculated every month and added to the previous cash balance. Active customers are last month's, plus new, minus churned, rounded to whole people. Cash keeps running below zero to show the size of the gap. Net burn is the same figure with the sign flipped, so negative burn means the company is adding cash. Break-even is the first month from which cash flow stays positive through Month 24.",
  },
  {
    title: "Valuation multiples",
    formula: "Month 24 active customers × ARPU × 12 × multiple",
    body: "10x ARR when LTV:CAC is at least 3 and churn is 5% or less. 6x when LTV:CAC is at least 1.5. 3x below that. The figure assumes the company is still funded in Month 24.",
  },
  {
    title: "Stress scenarios",
    formula: "Bull: churn × 0.8, CAC × 0.85. Bear: churn × 1.4, CAC × 1.3",
    body: "All three cases run through the same monthly engine. Price, customer growth, starting cash and fixed burn stay the same in each.",
  },
];

export const Methodology = () => (
  <footer className="mt-5">
    <details className="group border border-line bg-paper">
      <summary className="flex list-none items-center justify-between gap-4 px-4 py-3.5 hover:bg-sand [&::-webkit-details-marker]:hidden">
        <span className="font-serif text-xl font-medium">Financial Model Methodology &amp; Equations</span>
        <ChevronDown size={18} aria-hidden className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="grid gap-px border-t border-line bg-line md:grid-cols-2 xl:grid-cols-3">
        {EQUATIONS.map(({ title, formula, body }) => (
          <section key={title} className="bg-paper p-4">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="num mt-2 bg-sand px-2.5 py-2 text-xs leading-relaxed">{formula}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{body}</p>
          </section>
        ))}
      </div>
    </details>
  </footer>
);
