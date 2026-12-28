import type { RatioBand } from "@/lib/engine";

/** One place that maps financial health to colour. */
export const TONE: Record<RatioBand, { pill: string; text: string; cell: string }> = {
  healthy: { pill: "border-good bg-good-tint text-good-ink", text: "text-good-ink", cell: "bg-good-tint text-good-ink" },
  watch: { pill: "border-warn bg-warn-tint text-warn-ink", text: "text-warn-ink", cell: "bg-warn-tint text-warn-ink" },
  danger: { pill: "border-bad bg-bad-tint text-bad-ink", text: "text-bad-ink", cell: "bg-bad-tint text-bad-ink" },
};
