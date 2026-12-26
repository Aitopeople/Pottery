/**
 * Renders `design-system/effects/std/REFERENCE.md` and `REFERENCE.ko.md` from the chunks' docs, so the
 * reference an agent reads is always the one the code ships. `design-system/scripts/effects-reference.mjs`
 * writes the files; a test fails when they are out of date.
 */
import { COST_BASELINE_MS } from "./costs";
import { DOCS, type Text } from "./docs";
import { CHUNK_IDS, STD, chunkSymbols, type ChunkId } from "./index";

type Lang = keyof Text;

const GROUPS: Record<string, Text> = {
  coord: { en: "Coordinates", ko: "좌표" },
  noise: { en: "Hashes and noise", ko: "해시와 노이즈" },
  pattern: { en: "Pattern generators", ko: "패턴 생성기" },
  sdf: { en: "Signed distances and antialiasing", ko: "부호 거리와 안티에일리어싱" },
  color: { en: "Color", ko: "색" },
  finish: { en: "Finishing", ko: "마무리" },
  composite: { en: "Compositing between passes", ko: "패스 사이 합성" },
};

const LABELS = {
  title: { en: "Standard GLSL chunks", ko: "표준 GLSL 조각" },
  generated: {
    en: "Generated from `design-system/components/effects/std/*.ts` by `node design-system/scripts/effects-reference.mjs`. Do not edit; change the chunk's `doc` instead.",
    ko: "`design-system/components/effects/std/*.ts`에서 `node design-system/scripts/effects-reference.mjs`로 생성했다. 직접 고치지 말고 조각의 `doc`을 고친다.",
  },
  contents: { en: "Contents", ko: "목차" },
  chunk: { en: "Chunk", ko: "조각" },
  what: { en: "What it is", ko: "무엇인가" },
  cost: { en: "Cost", ko: "비용" },
  declares: { en: "Declares", ko: "선언" },
  parameter: { en: "Parameter", ko: "매개변수" },
  range: { en: "Range", ko: "범위" },
  meaning: { en: "Meaning", ko: "뜻" },
  returns: { en: "Returns", ko: "반환" },
  depends: { en: "Depends on", ko: "의존" },
  none: { en: "nothing", ko: "없음" },
  tier: { en: "Tier", ko: "등급" },
  example: { en: "Example", ko: "예" },
  mistakes: { en: "Common mistakes", ko: "흔한 실수" },
  source: { en: "Source", ko: "출처" },
  names: { en: "Names to chunks", ko: "이름으로 조각 찾기" },
  glslName: { en: "GLSL name", ko: "GLSL 이름" },
} satisfies Record<string, Text>;

function intro(lang: Lang, baselineMs: number): string {
  if (lang === "ko") {
    return [
      "효과의 GLSL이 부를 수 있는 것은 이 표준 조각뿐이다. `defineEffect`의 `uses`에 조각 id(`noise.fbm`)를 적으면 컴파일러가 그 조각과 의존 조각을 한 번씩, 의존 순서대로 셰이더에 넣는다. 조각이 선언하는 이름은 모두 그룹 이름으로 시작한다(`noise_fbm`, 상수는 `COLOR_BLEND_SCREEN`).",
      "",
      "- **색**: 레이어 사이에는 premultiplied linear RGB가 흐른다. 그라디언트는 OKLab에서 섞고, 빛은 linear에서 더하며, sRGB 인코딩과 디더는 출력 단계가 한 번만 한다. 색 토큰은 CPU에서 OKLab으로 바뀌어 들어온다(`runtime/color.ts`).",
      "- **좌표**: `c.uv`는 0–1(y 위쪽), `c.px`는 CSS px다. 원이 둥글어야 하면 `coord_aspect`를 쓴다.",
      "- **해시**: 모든 난수는 정수 PCG 해시에서 나온다. `fract(sin(...))`는 컴파일러가 거부한다.",
      `- **비용**: 조각을 픽셀마다 한 번 부르는 셰이더를 SwiftShader(verify가 쓰는 CPU 렌더러), 1280×720에서 잰 값이다. 같은 조건에서 sin 하나짜리 평평한 그라디언트(${baselineMs.toFixed(1)}ms)를 1로 둔 배수와 ms를 함께 적는다. 1이면 패스 자체 비용이라 사실상 공짜다. 비교 기준으로, T1 예산은 효과 하나 전체에 같은 렌더러에서 25ms다. 실제 GPU에서는 차이가 훨씬 작지만 순서는 대체로 같다.`,
    ].join("\n");
  }
  return [
    "These chunks are all an effect's GLSL may call. Name a chunk id (`noise.fbm`) in `defineEffect`'s `uses` and the compiler includes that chunk and its dependencies once each, in dependency order. Every name a chunk declares starts with its group (`noise_fbm`; constants like `COLOR_BLEND_SCREEN`).",
    "",
    "- **Color**: layers pass premultiplied linear RGB. Gradients mix in OKLab, light adds in linear, and the output stage encodes sRGB and dithers once. Token colors arrive as OKLab, converted on the CPU (`runtime/color.ts`).",
    "- **Coordinates**: `c.uv` is 0–1 with y up; `c.px` is CSS px. Use `coord_aspect` when circles must stay round.",
    "- **Hashes**: all randomness comes from integer PCG hashes. The compiler rejects `fract(sin(...))`.",
    `- **Cost**: one call of the chunk per pixel, measured on SwiftShader (the CPU renderer verify uses) at 1280×720, as a multiple of a flat gradient with one sin measured in the same runs (${baselineMs.toFixed(1)} ms), and in ms. 1 is the pass itself, so about free. For scale, the T1 budget is 25 ms for a whole effect on the same renderer. Real GPUs narrow the gaps, but the order mostly holds.`,
  ].join("\n");
}

/** GitHub's anchor for a "### `group.name`" heading. */
/** Korean for the ranges that are words rather than numbers; the rest read the same in both languages. */
export const RANGE_KO: Record<string, string> = {
  any: "제한 없음",
  radians: "라디안",
  "signed distance": "부호 거리",
  pixels: "픽셀",
  "device px": "장치 px",
  "CSS px": "CSS px",
  distances: "거리",
  centered: "가운데가 원점",
  "whole numbers": "정수",
  "see params": "매개변수 참고",
  "near p": "p 근처",
  "units of p": "p 단위",
  "units of p; radius > 0": "p 단위; radius > 0",
  "same length as p": "p와 같은 길이",
  "same space as the input": "입력과 같은 공간",
  "within the values": "values 범위 안",
  "within the field's range": "필드 값의 범위 안",
  "linear filtering": "linear 필터링",
  "mipmapped, linear filtering": "밉맵, linear 필터링",
  "radians per unit, radians": "단위당 라디안, 라디안",
  "xyz color, w position": "xyz 색, w 위치",
  "xyz weighted values, w weights": "xyz 가중한 값, w 가중치",
  "xy center, z radius": "xy 중심, z 반지름",
  "xy any; z > 0 in front, −1 above the horizon": "xy 제한 없음; z는 앞쪽에서 > 0, 지평선 위에서 −1",
  "x ≥ 0; y in −π…π": "x ≥ 0; y는 −π…π",
  "short side −0.5…0.5, long side wider": "짧은 변 −0.5…0.5, 긴 변은 더 넓음",
  "premultiplied; add may exceed 1": "premultiplied; add는 1을 넘을 수 있음",
  "grain −0.5…0.5; color linear": "그레인 −0.5…0.5; 색은 linear",
  "encode 0–1; decode 0–249": "인코딩 0–1; 디코딩 0–249",
  "cell: xy −0.5…0.5, zw px; dot 0–1": "칸: xy −0.5…0.5, zw px; 점 0–1",
  "capsule ≥ −r; segment: x ≥ 0, y 0–1": "캡슐 ≥ −r; 선분: x ≥ 0, y 0–1",
  "about −3…3": "약 −3…3",
  "about −1…1": "약 −1…1",
  "L 0–1, a/b about −0.4…0.4": "L 0–1, a/b 약 −0.4…0.4",
  "L 0–1, C 0–0.4, h radians": "L 0–1, C 0–0.4, h 라디안",
  "≥ 0, units of a and b": "≥ 0, a·b와 같은 단위",
  "> 0, units of d": "> 0, d와 같은 단위",
  "0–1 inside the content; outside it under contain": "콘텐츠 안은 0–1, contain이면 밖으로 벗어남",
  "0–1 encoded": "0–1 (인코딩된 값)",
  "0–1 (linear may exceed 1)": "0–1 (linear는 1을 넘을 수 있음)",
  "0–0.5 each": "각각 0–0.5",
};

const range = (r: string, lang: Lang) => (lang === "ko" ? (RANGE_KO[r] ?? r) : r);

const anchor = (id: ChunkId) => id.replace(".", "").toLowerCase();

function costLine(id: ChunkId, lang: Lang): string {
  const { ms, relative, ops } = DOCS[id].cost;
  return lang === "ko" ? `${relative}× (${ms}ms). ${ops.ko}.` : `${relative}× (${ms} ms). ${ops.en}.`;
}

/** Cells of a Markdown table: no pipes or line breaks. */
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

const SIGNATURE: Record<string, string> = {
  generator: "vec4 effect(Ctx c)",
  pointwise: "vec4 effect(Ctx c, vec4 below)",
  gather: "vec4 effect(Ctx c, sampler2D below)",
  shape: "float effect(Ctx c)",
};

function chunkSection(id: ChunkId, lang: Lang): string {
  const doc = DOCS[id];
  const { deps } = STD[id];
  const out: string[] = [`### \`${id}\``, "", doc.summary[lang], ""];
  out.push(`**${LABELS.declares[lang]}**`, "", "```glsl", ...doc.signatures, "```", "");
  if (doc.params.length) {
    out.push(`| ${LABELS.parameter[lang]} | ${LABELS.range[lang]} | ${LABELS.meaning[lang]} |`, "| --- | --- | --- |");
    for (const p of doc.params) out.push(`| \`${cell(p.name)}\` | ${cell(range(p.range, lang))} | ${cell(p.text[lang])} |`);
    out.push("");
  }
  out.push(`**${LABELS.returns[lang]}** (${range(doc.returns.range, lang)}): ${doc.returns.text[lang]}`, "");
  out.push(`**${LABELS.cost[lang]}**: ${costLine(id, lang)}`, "");
  if (doc.tier) out.push(`**${LABELS.tier[lang]}**: ${doc.tier[lang]}`, "");
  out.push(`**${LABELS.depends[lang]}**: ${deps.length ? deps.map((d) => `[\`${d}\`](#${anchor(d)})`).join(", ") : LABELS.none[lang]}`, "");
  out.push(`**${LABELS.example[lang]}** (\`${doc.example.kind}\`)`, "", "```glsl", `${SIGNATURE[doc.example.kind]} {`, ...doc.example.glsl.split("\n").map((l) => `  ${l}`), "}", "```", "");
  out.push(`**${LABELS.mistakes[lang]}**`, "", ...doc.mistakes.map((m) => `- ${m[lang]}`), "");
  if (doc.credit) out.push(`**${LABELS.source[lang]}**: ${doc.credit}`, "");
  return out.join("\n");
}

/** The whole reference in one language. */
export function renderReference(lang: Lang, baselineMs = COST_BASELINE_MS): string {
  const groups = [...new Set(CHUNK_IDS.map((id) => id.split(".")[0]))];
  const out: string[] = [`# ${LABELS.title[lang]}`, "", `<!-- ${LABELS.generated[lang]} -->`, "", intro(lang, baselineMs), ""];
  out.push(`## ${LABELS.contents[lang]}`, "", `| ${LABELS.chunk[lang]} | ${LABELS.what[lang]} | ${LABELS.cost[lang]} |`, "| --- | --- | ---: |");
  for (const id of CHUNK_IDS) {
    // The first sentence, or two when the first is only a label ("Tone mapping.").
    const sentences = DOCS[id].summary[lang].split(/(?<=[.:])\s/);
    const first = sentences[0].length < 24 && sentences[1] ? `${sentences[0]} ${sentences[1]}` : sentences[0];
    out.push(`| [\`${id}\`](#${anchor(id)}) | ${cell(first)} | ${DOCS[id].cost.relative}× |`);
  }
  out.push("");
  for (const group of groups) {
    out.push(`## \`${group}\`: ${GROUPS[group][lang]}`, "");
    for (const id of CHUNK_IDS.filter((c) => c.startsWith(`${group}.`))) out.push(chunkSection(id, lang));
  }
  out.push(`## ${LABELS.names[lang]}`, "", `| ${LABELS.glslName[lang]} | ${LABELS.chunk[lang]} |`, "| --- | --- |");
  const names = CHUNK_IDS.flatMap((id) => chunkSymbols(id).map((name) => [name, id] as const)).sort(([a], [b]) => a.localeCompare(b));
  for (const [name, id] of names) out.push(`| \`${name}\` | [\`${id}\`](#${anchor(id)}) |`);
  out.push("");
  return out.join("\n");
}
