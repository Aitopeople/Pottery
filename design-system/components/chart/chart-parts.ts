/** Normalize one non-negative stack. Never inflate remaining shares when a value is missing. */
export function chartPercent(values: readonly (number | null | undefined)[]): (number | null)[] {
  const total = values.reduce<number>((sum, value) =>
    value == null || value < 0 || !Number.isFinite(value) ? NaN : sum + value, 0);
  return values.map(value => total > 0 && Number.isFinite(total) && value != null ? value / total * 100 : null);
}

/** A tuple works for a floating Bar or a range Area. Reversed or incomplete bounds leave a gap. */
export function chartInterval(low: number | null | undefined, high: number | null | undefined): [number, number] | null {
  return low != null && high != null && Number.isFinite(low) && Number.isFinite(high) && low <= high ? [low, high] : null;
}
