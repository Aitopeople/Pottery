import type { ResolvedConfig } from "../config.js";
import { matchesAny } from "../util.js";

/** What a file is for: a screen people work in, or a page that shows the brand (a landing, a campaign). */
export type FileSurface = "app" | "marketing";

/** The surface `pottery.config.ts` gives a file. A file listed as both is a mistake in the config, so the check stops. */
export function declaredSurface(file: string, config: Pick<ResolvedConfig, "surfaces" | "drift">): FileSurface | undefined {
  const marketing = matchesAny(file, config.surfaces.marketing);
  const app = matchesAny(file, config.drift.appPaths);
  if (marketing && app) throw new Error(`pottery config: ${file} is under both surfaces.marketing and drift.appPaths. Keep it in one`);
  return marketing ? "marketing" : app ? "app" : undefined;
}
