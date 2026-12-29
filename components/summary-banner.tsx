import type { Analysis } from "@/lib/engine";
import { getSummary } from "@/lib/summary";
import { TONE } from "./tone";

export const SummaryBanner = ({ analysis }: { analysis: Analysis }) => {
  const { headline, body, band } = getSummary(analysis);
  return (
    <section aria-label="The short answer" className={`mt-5 border-l-4 px-5 py-4 ${TONE[band].pill}`}>
      <h2 className="font-serif text-2xl leading-tight font-semibold">{headline}</h2>
      <p className="mt-1.5 max-w-[75ch] text-[15px] leading-relaxed text-ink tabular-nums">{body}</p>
    </section>
  );
};
