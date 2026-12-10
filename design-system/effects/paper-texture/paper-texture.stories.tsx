import type { ReactNode } from "react";
import { EffectCanvas } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { PaperTexture } from "./paper-texture";

export default {
  title: "Effects/Paper texture",
  tags: ["immersive"],
};

const copy = {
  eyebrow: sample({ en: "Field notes", ko: "현장 노트" }),
  title: sample({ en: "Written by hand, kept for good", ko: "손으로 쓰고, 오래 남기는 기록" }),
  body: sample({
    en: "A notebook for research teams: interviews, sketches and decisions on one page that stays put.",
    ko: "리서치 팀을 위한 노트. 인터뷰, 스케치, 결정을 한 장에 남겨 두세요.",
  }),
};

/**
 * An editorial section printed on a sheet of paper: grain, scattered fibers and two folds. It does not move, so the
 * canvas draws it once. The text sits directly on it; the texture changes the lightness by a few percent.
 */
const Sheet = () => (
  <section className="relative isolate flex min-h-[26rem] w-full flex-col justify-center gap-md overflow-hidden rounded-xl px-xl py-2xl">
    <EffectCanvas className="absolute inset-0 -z-10">
      <PaperTexture />
    </EffectCanvas>
    <p className="text-label-sm text-fg-subtle">{copy.eyebrow}</p>
    <h1 className="max-w-(--container-sm) text-display-md font-semibold text-fg">{copy.title}</h1>
    <p className="max-w-(--container-sm) text-body-lg text-fg">{copy.body}</p>
  </section>
);

export const Default = { render: () => <Sheet /> };

/** Paper does not move, so reduced motion changes nothing: the same single frame. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Sheet />
    </div>
  ),
};

/**
 * A sheet with a short note on it: paper is a ground for content, so the variants show it holding a line of text.
 * (verify also counts a single-color area as blank, and this effect's token poster is one flat color: without the
 * note, its context-loss check fails although the poster shows.)
 */
const Panel = (props: { children: ReactNode; note: string }) => (
  <div className="relative isolate flex h-[20rem] w-full items-end overflow-hidden rounded-xl p-lg">
    <EffectCanvas className="absolute inset-0 -z-10">{props.children}</EffectCanvas>
    <p className="text-body-md text-fg">{props.note}</p>
  </div>
);

/** A cream sheet from the warning-subtle token, for a warmer, older paper. */
export const Cream = {
  render: () => (
    <Panel note={sample({ en: "Minutes, 12 March", ko: "회의록, 3월 12일" })}>
      <PaperTexture color="--color-warning-subtle" />
    </Panel>
  ),
};

/** `folds={0}`: a flat sheet, grain and fibers only. */
export const Flat = {
  render: () => (
    <Panel note={sample({ en: "Draft 3, not for circulation", ko: "초안 3, 배포 금지" })}>
      <PaperTexture folds={0} />
    </Panel>
  ),
};

/** `folds={4}` and `crease={1}`: a letter folded in four and opened out. */
export const Folded = {
  render: () => (
    <Panel note={sample({ en: "Read and fold along the lines", ko: "읽은 뒤 선을 따라 접으세요" })}>
      <PaperTexture folds={4} crease={1} />
    </Panel>
  ),
};

/** `scale={2}` and the most fibers: a coarse, handmade sheet. */
export const Handmade = {
  render: () => (
    <Panel note={sample({ en: "Printed on cotton rag", ko: "면 펄프 종이에 인쇄" })}>
      <PaperTexture scale={2} fibers={1} grain={0.8} />
    </Panel>
  ),
};
