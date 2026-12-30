/** Map a numeric range to ordered colors. For a diverging scale include a middle stop. */
export function chartScale(domain: readonly [number, number] | readonly [number, number, number], colors: readonly string[], missing = "transparent") {
  const [low, middle, high = middle] = domain;
  if (!colors.length || !domain.every(Number.isFinite) || low > middle || middle > high ||
    (domain.length === 3 && (low === middle || middle === high))) throw new RangeError("Invalid chart scale");
  return (value: number | null | undefined) => {
    if (value == null || !Number.isFinite(value)) return missing;
    const ratio = low === high ? 0.5 : domain.length === 2 ? (value - low) / (high - low)
      : value < middle ? 0.5 * (value - low) / (middle - low) : 0.5 + 0.5 * (value - middle) / (high - middle);
    return colors[Math.round(Math.min(1, Math.max(0, ratio)) * (colors.length - 1))];
  };
}

/** Fractions use the supplied denominator, including categories with very small shares. */
export function chartShare(value: number | null, total: number) {
  return value != null && Number.isFinite(value) && Number.isFinite(total) && total > 0 ? value / total : null;
}

/** Boundary values belong to the higher interval. Use the same cuts in the legend. */
export function chartThreshold<T>(cuts: readonly number[], stops: readonly T[], missing: T) {
  if (stops.length !== cuts.length + 1 || cuts.some((n, i) =>
    !Number.isFinite(n) || (i > 0 && cuts[i - 1] >= n))) throw new RangeError("Invalid chart thresholds");
  return (value: number | null | undefined) => {
    if (value == null || !Number.isFinite(value)) return missing;
    const index = cuts.findIndex(cut => value < cut);
    return stops[index < 0 ? cuts.length : index];
  };
}
