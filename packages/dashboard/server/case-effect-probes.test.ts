import { expect, it } from "vitest";
import { probeEffect } from "./case-effect-probes.js";
import type { Condition, PwPage } from "./verify.js";

const sample = {
  id: "stage", state: "live", layers: [{ effect: "tone", visible: true }],
  rect: { width: 320, height: 200 }, rendered: { count: 2, reduced: true },
  idle: true, pixels: 64000,
};
function observe(mode: "review-layer" | "reduced", changes = {}, surface = {}) {
  const page = { evaluate: async (fn: unknown) => typeof fn === "string"
    ? { canvases: [{ ...sample, ...changes }] }
    : { fits: true, content: true, poster: false, headings: 1, ...surface } } as unknown as PwPage;
  return probeEffect({ page, caseId: "tone." + mode, target: "effects/tone.stories.tsx::Graded",
    findings: [], condition: {} as Condition });
}

it("requires actual frames and fitted bounds without comparing the creative composition", async () => {
  expect((await observe("review-layer")).ok).toBe(true);
  expect((await observe("review-layer", {}, { fits: false })).ok).toBe(false);
  expect((await observe("review-layer", { error: { message: "shader" } })).ok).toBe(false);
  await expect(observe("review-layer", { layers: [] })).rejects.toThrow("visible layer");
  await expect(observe("review-layer", { rendered: null })).rejects.toThrow("frame");
});

it("separates reduced-motion fallback, continuous movement and unavailable GPU evidence", async () => {
  const gpu = { state: "unavailable", reason: "no-webgl2", rendered: null };
  await expect(observe("review-layer", gpu)).rejects.toThrow("no-webgl2");
  expect((await observe("reduced", gpu, { poster: true, headings: 0 })).ok).toBe(true);
  expect((await observe("reduced", gpu, { headings: 0 })).ok).toBe(false);
  expect((await observe("reduced", { idle: false })).ok).toBe(false);
  expect((await observe("reduced", {}, { content: false })).ok).toBe(false);
  expect((await observe("reduced")).ok).toBe(true);
});
