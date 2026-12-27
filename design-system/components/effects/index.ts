/**
 * The effects runtime's public surface: what an effect file and a page import as `@/lib/effects`.
 * The contract is design-system/effects/README.md.
 */

export { defineEffect, layer, MAX_COLORS } from "./define";
export type { CommonLayerProps, DefinedEffect, LayerComponent, LayerInput } from "./define";
export { configureEffectRuntime, type EffectRuntimeOptions } from "./runtime/mount";
export { EffectCanvas, PauseToggle, pauseLabels } from "./canvas";
export type { EffectCanvasProps, PauseLabels, PauseToggleProps, Poster } from "./canvas";
export { placedShape, placedShapeProps } from "./shape";
export { planTree } from "./runtime/compile";
export { STD } from "./std/index";
export type { ChunkId } from "./std/index";
export { EffectCompileError } from "./types";
export type * from "./types";
// Scroll scenes (design-system/recipes/scroll-scene) register their root here and read the same scroll value.
export { onSceneLayout, readScene, readScroll, registerScene, remeasureScenes, sceneProgress } from "./runtime/bindings";
export type { SceneMode } from "./runtime/bindings";
export { anchorFrame, anchorPreprocess, cached, coverageOf, edgeGradient, fieldLayout, fieldTexture, fieldTextureAsync, findAnchor, rasterSvg, rasterText, signedDistance, svgSourceProblem, textKey } from "./runtime/preprocess";
export type { FieldLayout } from "./runtime/preprocess";
export { PointerTrail, TRAIL_POINTS, trailIn } from "./runtime/pointer-trail";
