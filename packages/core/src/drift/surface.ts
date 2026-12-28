import type { ResolvedConfig } from "../config.js";
import { matchesAny } from "../util.js";

/** Labels may overlap. Only the legacy policy needs a single surface. */
export function declaredSurface(file: string, config: Pick<ResolvedConfig, "surfaces" | "drift">) {
  const marketing = matchesAny(file, config.surfaces.marketing);
  const app = matchesAny(file, config.drift.appPaths);
  if (marketing && app && config.drift.observation === "legacy") throw new Error(`pottery config: ${file} is under both surfaces.marketing and drift.appPaths. Keep it in one`);
  return { marketing, app };
}
