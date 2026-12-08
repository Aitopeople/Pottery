/**
 * Motion token values as the theme screen edits them: durations in ms, easings as cubic-bezier().
 */

/** Advanced-tab category for the motion tokens, which live in three namespaces. */
export const MOTION_NAMESPACES = ["transition-duration", "ease", "motion"];

/** "150ms" → 150, "0.2s" → 200; anything else is not a duration the number field can show. */
export function parseDuration(value: string): number | undefined {
  const m = /^(\d*\.?\d+)(ms|s)$/.exec(value.trim());
  if (!m) return undefined;
  return Math.round(Number(m[1]) * (m[2] === "s" ? 1000 : 1) * 1000) / 1000;
}

const NUMBER = String.raw`\s*(-?\d*\.?\d+)\s*`;
const BEZIER = new RegExp(`^cubic-bezier\\(${NUMBER},${NUMBER},${NUMBER},${NUMBER}\\)$`, "i");

/**
 * The four control points of a `cubic-bezier()`, or undefined when the text is not a valid one. CSS
 * requires both x values within 0–1 (the curve must stay a function of time); y may overshoot.
 */
export function parseBezier(value: string): [number, number, number, number] | undefined {
  const m = BEZIER.exec(value.trim());
  if (!m) return undefined;
  const points = [m[1], m[2], m[3], m[4]].map(Number) as [number, number, number, number];
  if (points.some((n) => !Number.isFinite(n))) return undefined;
  if (points[0] < 0 || points[0] > 1 || points[2] < 0 || points[2] > 1) return undefined;
  return points;
}

/** One spelling per curve, so "cubic-bezier(0.2,0,0,1)" and "cubic-bezier(.2, 0, 0, 1)" compare equal. */
export function normalizeBezier(value: string): string | undefined {
  const p = parseBezier(value);
  return p && `cubic-bezier(${p.join(", ")})`;
}

/** Curves people know by name. The CSS keywords are written out, since the token type is cubicBezier. */
export const COMMON_EASINGS = [
  { label: "linear", value: "cubic-bezier(0, 0, 1, 1)" },
  { label: "CSS ease", value: "cubic-bezier(0.25, 0.1, 0.25, 1)" },
  { label: "CSS ease-in", value: "cubic-bezier(0.42, 0, 1, 1)" },
  { label: "CSS ease-out", value: "cubic-bezier(0, 0, 0.58, 1)" },
  { label: "CSS ease-in-out", value: "cubic-bezier(0.42, 0, 0.58, 1)" },
  { label: "Material standard", value: "cubic-bezier(0.2, 0, 0, 1)" },
];
