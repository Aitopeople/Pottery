/**
 * The effects runtime's public surface: what an effect file and a page import as `@/lib/effects`.
 * The contract is design-system/effects/README.md.
 */

export { defineEffect, layer, MAX_COLORS } from "./define";
export type { CommonLayerProps, DefinedEffect, LayerComponent, LayerInput } from "./define";
export { EffectCanvas, PauseToggle, pauseLabels } from "./canvas";
export type { EffectCanvasProps, PauseLabels, PauseToggleProps, Poster } from "./canvas";
export { planTree } from "./runtime/compile";
export { STD } from "./std/index";
export type { ChunkId } from "./std/index";
export { EffectCompileError } from "./types";
export type * from "./types";
// Scroll scenes (design-system/recipes/scroll-scene) register their root here and read the same scroll value.
export { readScroll, registerScene, remeasureScenes, sceneProgress } from "./runtime/bindings";
export type { SceneMode } from "./runtime/bindings";
