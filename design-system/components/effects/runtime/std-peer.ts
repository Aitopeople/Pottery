/**
 * TEMPORARY: the standard chunk registry the compiler includes from by default. Part (c) writes
 * `std/index.ts`; until it is merged this is empty, so the compiler builds and its tests pass their own small
 * registry. At the merge, replace this file's body with:
 *
 *   export { STD } from "../std/index";
 */

import type { StdRegistry } from "./compile-glsl";

export const STD: StdRegistry = {};
