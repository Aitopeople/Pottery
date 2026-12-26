import type { ResolvedConfig } from "../config.js";
import { readProvenance } from "../registry/provenance.js";
import { matchesAny } from "../util.js";
import type { ImmersiveIndex } from "./immersive.js";

/** What a file is for: a screen people work in, or a page that shows the brand (a landing, a campaign). */
export type FileSurface = "app" | "marketing";

/** Parts that several templates share serve app screens too, whichever template installed them first. */
const SHARED_PART = /(?:^|\/)shared\/parts\//;

/** The surface `pottery.config.ts` gives a file. A file listed as both is a mistake in the config, so the check stops. */
export function declaredSurface(file: string, config: Pick<ResolvedConfig, "surfaces" | "drift">): FileSurface | undefined {
  const marketing = matchesAny(file, config.surfaces.marketing);
  const app = matchesAny(file, config.drift.appPaths);
  if (marketing && app) throw new Error(`pottery config: ${file} is under both surfaces.marketing and drift.appPaths. Keep it in one`);
  return marketing ? "marketing" : app ? "app" : undefined;
}

/**
 * Whether product code is checked as a marketing page. The config decides; without it, a file installed from a
 * marketing template is one (its provenance line). Nothing is guessed from the code: any other file is an app screen.
 */
export function isMarketing(file: string, code: string, declared: FileSurface | undefined, index: ImmersiveIndex): boolean {
  if (declared) return declared === "marketing";
  if (SHARED_PART.test(file)) return false;
  const template = readProvenance(code)?.name;
  return !!template && index.templates.get(template) === "marketing";
}
