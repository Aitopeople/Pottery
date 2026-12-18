/**
 * Renders the catalog the `pottery-immersive` skill ships (`skills/pottery-immersive/references/catalog.md`
 * and `catalog.ko.md`) from what the effects and recipes themselves declare: each effect's `defineEffect`
 * (kind, tier, mood, props with ranges, defaults and bindings, its light-theme treatment and the
 * configurations that count as a lower tier) and `registry-item.json` (passes, what it installs with), and each recipe's `registry-item.json`. Nothing here is written by hand per effect, so the
 * list an agent reads cannot drift from the code. `effects-catalog.test.ts` fails when the files on disk
 * differ; `node design-system/scripts/effects-catalog.mjs` writes them.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { EffectDefinition, LayerComponent, PropSpec } from "@/lib/effects";

export type Lang = "en" | "ko";
type Text = Record<Lang, string>;

export interface EffectItem {
  name: string;
  title?: string;
  description: string;
  i18n?: { ko?: { title?: string; description?: string } };
  registryDependencies?: string[];
  files: { path: string; type: string }[];
  meta: { effect: { kind: string; tier: string; passes: number; themes?: { light?: string }; budgetWhen?: { props: Record<string, number | boolean | string>; as: string }[] } };
}

export interface RecipeItem {
  name: string;
  description: string;
  i18n?: { ko?: { description?: string } };
  registryDependencies?: string[];
  meta: { recipe: { surface: "marketing" | "app"; weight: "light" | "heavy"; loops: boolean; scroll?: boolean; needs?: string[] } };
}

export interface CatalogSource {
  effects: { def: EffectDefinition; item: EffectItem }[];
  recipes: RecipeItem[];
}

/** Where the skill and its references live. */
export const SKILL_DIR = resolve(import.meta.dirname, "../../skills/pottery-immersive");

const effectSources = import.meta.glob<Record<string, unknown>>(["../effects/*/*.ts", "!../effects/*/*.test.ts"]);

function items<T extends { name: string }>(dir: string): T[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "registry-item.json")))
    .map((d) => JSON.parse(readFileSync(join(dir, d.name, "registry-item.json"), "utf8")) as T);
}

/** Every catalog effect (its `defineEffect` and its item) and every recipe's item, from design-system/effects and /recipes. */
export async function loadCatalog(): Promise<CatalogSource> {
  const effects: CatalogSource["effects"] = [];
  for (const item of items<EffectItem>(resolve(import.meta.dirname, "../effects"))) {
    const main = item.files.find((f) => f.type === "registry:ui")!;
    const mod = await effectSources[`../effects/${item.name}/${main.path}`]();
    const Layer = mod[pascal(item.name)] as LayerComponent | undefined;
    if (!Layer?.effect) throw new Error(`${main.path} does not export the layer component ${pascal(item.name)}`);
    effects.push({ def: Layer.effect as unknown as EffectDefinition, item });
  }
  return { effects, recipes: items<RecipeItem>(resolve(import.meta.dirname, "../recipes")) };
}

/** The order layers stack in (`pottery-immersive` I3), which is also the order the catalog lists kinds in. */
export const KIND_ORDER = ["generator", "shape", "pointwise", "warp", "gather", "history"] as const;

/** Items every effect or recipe installs with, which say nothing about the effect itself. */
const BASE_ITEMS = new Set(["effects", "motion-base", "utils"]);

export const pascal = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

const L = {
  title: { en: "Effect and recipe catalog", ko: "효과와 레시피 카탈로그" },
  generated: {
    en: "Generated from each effect's `defineEffect` and `registry-item.json` (`design-system/effects/*/`) and each recipe's `registry-item.json` (`design-system/recipes/*/`) by `node design-system/scripts/effects-catalog.mjs`. Do not edit; change the effect or the recipe.",
    ko: "효과마다의 `defineEffect`와 `registry-item.json`(`design-system/effects/*/`), 레시피마다의 `registry-item.json`(`design-system/recipes/*/`)에서 `node design-system/scripts/effects-catalog.mjs`로 생성했다. 직접 고치지 말고 효과나 레시피를 고친다.",
  },
  effects: { en: "Effects", ko: "효과" },
  recipes: { en: "Recipes", ko: "레시피" },
  props: { en: "Props", ko: "Props" },
  effect: { en: "Effect", ko: "효과" },
  recipe: { en: "Recipe", ko: "레시피" },
  kind: { en: "Kind", ko: "종류" },
  tier: { en: "Tier", ko: "등급" },
  passes: { en: "Passes", ko: "패스" },
  theme: { en: "Light theme", ko: "라이트 테마" },
  mood: { en: "Mood", ko: "분위기" },
  what: { en: "What it draws", ko: "그리는 것" },
  whatRecipe: { en: "What it does", ko: "하는 일" },
  surface: { en: "Surface", ko: "표면" },
  weight: { en: "Weight", ko: "무게" },
  loops: { en: "Loops", ko: "반복" },
  scroll: { en: "Reads scroll", ko: "스크롤 읽음" },
  needs: { en: "Needs", ko: "필요" },
  yes: { en: "yes", ko: "예" },
  no: { en: "no", ko: "아니오" },
  none: { en: "—", ko: "—" },
  noProps: { en: "No props of its own.", ko: "자기 props가 없다." },
} satisfies Record<string, Text>;

const KIND_HEADINGS: Record<(typeof KIND_ORDER)[number], Text> = {
  generator: { en: "Generators", ko: "생성기" },
  shape: { en: "Shapes and masks", ko: "도형과 마스크" },
  pointwise: { en: "Pointwise layers: color, finish, light", ko: "pointwise 레이어: 색, 마무리, 빛" },
  warp: { en: "Warps", ko: "워프" },
  gather: { en: "Gathers", ko: "gather" },
  history: { en: "History", ko: "history" },
};

function intro(lang: Lang, effects: number, recipes: number): string {
  if (lang === "ko") {
    return [
      `Pottery 기본 디자인 시스템의 효과 ${effects}개와 레시피 ${recipes}개다. 이 스킬과 함께 온 CLI 시점의 목록이므로, 프로젝트의 레지스트리는 다를 수 있다. \`pottery find --kind effect\`와 \`pottery find --kind recipe\`가 그 프로젝트에 있는 것을 보여 주고, 효과마다의 \`effect.md\`가 쓰지 않을 때를 말한다.`,
      "",
      "읽는 법:",
      "",
      "- **종류**는 레이어가 무엇을 읽는지, 그래서 비용이 얼마인지를 말한다. `generator`, `shape`, `pointwise`, `warp`는 셰이더 하나로 접힌다. `gather`는 아래 레이어를 먼저 텍스처로 그리고(패스 하나 추가), `history`는 이전 프레임을 유지한다(패스 둘 추가).",
      "- **등급**: T0은 움직이지 않고, T1은 전체 해상도 패스 하나, T2는 절반 해상도 필드, T3는 명시적 opt-in이다. 페이지 비용은 레이어마다 T1 = 1, T2 = 3, T3 = 5로 더한다(T0 = 0).",
      "- 등급 옆의 \"`levels={1}`일 때 T1\" 같은 표시는 그 설정일 때 페이지 예산에서 낮은 등급으로 센다는 뜻이다(비용, 그리고 뷰포트당 T2 하나 규칙). 그릴 때는 여전히 원래 등급으로 그린다.",
      "- **라이트 테마**: `ink`는 라이트 테마에서 어둠 위의 빛 대신 종이 위의 잉크로 그린다. `own`은 그 효과만의 다른 처리가 있다. `—`는 두 테마에서 같은 그림이라는 뜻이다. 토큰 색으로 면을 채우는 효과는 토큰을 따라 테마가 바뀌지만, 빛을 그리는 효과(글로우, 광선, 네온)는 두 테마 모두에서 어두운 면 위에 둔다.",
      "- **패스**는 그 효과 하나만 캔버스에 있을 때의 수다. 쌓은 결과의 패스 수는 `data-passes`와 필름스트립이 말한다.",
      "- prop은 `이름` 범위(기본값) 순으로 적는다. **바인딩**은 그 prop이 값 대신 받을 수 있는 바인딩이다(`time`, `pointer`, `scroll`, `intro`, `scroll-velocity`). 적혀 있지 않으면 값만 받는다.",
      "- **컴파일 시점** prop은 셰이더 소스의 일부다. 바꾸면 다시 컴파일하므로 바인딩하거나 프레임마다 바꾸지 않는다.",
      "- 색 prop은 토큰 변수(`--color-primary`)만 받는다.",
      "- 레이어 컴포넌트는 이름의 PascalCase다. `mesh-gradient`는 `@/components/ui/effects/mesh-gradient`의 `<MeshGradient>`, 레시피는 `@/components/ui/recipes/<이름>`이다.",
      "- 레시피의 **표면**은 `marketing`(랜딩, 제품 소개, 캠페인 페이지)이거나 `app`이다. **무게** `heavy`는 캔버스, 반복, 고정 장면 중 하나가 있다는 뜻이다. **반복**은 스스로 5초 넘게 움직인다는 뜻이고, **필요**의 `motion`은 Motion 라이브러리다.",
    ].join("\n");
  }
  return [
    `The ${effects} effects and ${recipes} recipes of Pottery's default design system, as of the CLI these skills came with. A project's registry may differ: \`pottery find --kind effect\` and \`pottery find --kind recipe\` list what it has, and each effect's \`effect.md\` says when not to use it.`,
    "",
    "How to read it:",
    "",
    "- **Kind** says what a layer reads, and so what it costs. `generator`, `shape`, `pointwise` and `warp` fold into one shader. A `gather` renders the layers below to a texture first (one more pass); a `history` keeps the previous frame (two more).",
    "- **Tier**: T0 does not move, T1 is one pass at full resolution, T2 is a half-resolution field, T3 is an explicit opt-in. Page cost adds T1 = 1, T2 = 3, T3 = 5 per layer (T0 = 0).",
    "- A mark such as \"T1 with `levels={1}`\" beside a tier means the layer counts as that lower tier in the page budget in that configuration (its cost, and the one-T2-layer-per-viewport rule). It still renders as its own tier.",
    "- **Light theme**: `ink` draws ink on paper in a light theme instead of light on dark; `own` has another treatment of its own; `—` is one picture in both themes. An effect that fills with token colors follows the theme through its tokens, but one that draws light (a glow, a beam, neon) belongs on a surface that is dark in both themes.",
    "- **Passes** is the effect alone in a canvas. For a stack, `data-passes` and the filmstrip say the count.",
    "- A prop reads `name` range (default). **Binds** lists the bindings the prop takes in place of a value (`time`, `pointer`, `scroll`, `intro`, `scroll-velocity`); without it, the prop takes values only.",
    "- A **compile-time** prop is part of the shader's source: changing it recompiles, so do not bind it or change it every frame.",
    "- Color props take token variables (`--color-primary`) only.",
    "- The layer component is the PascalCase name: `mesh-gradient` is `<MeshGradient>` from `@/components/ui/effects/mesh-gradient`; a recipe is `@/components/ui/recipes/<name>`.",
    "- A recipe's **surface** is `marketing` (landing, product and campaign pages) or `app`. **Weight** `heavy` means a canvas, a loop or a pinned scene. **Loops** means it moves on its own for more than 5 seconds, and `motion` under **Needs** is the Motion library.",
  ].join("\n");
}

/** `0.5`, `-1`, `[0.5, 0.5]`: numbers as an author would type them. */
const num = (n: number) => String(n);
const range = ([lo, hi]: readonly [number, number]) => `${num(lo)}–${num(hi)}`;
const code = (text: string) => `\`${text}\``;
const list = (items: readonly string[]) => items.join(", ");

/** What a prop takes, and its default, in one phrase. */
function propValue(spec: PropSpec, lang: Lang): string {
  const ko = lang === "ko";
  switch (spec.type) {
    case "number":
      return `${range(spec.range)} (${num(spec.default)})`;
    case "int":
      return `${range(spec.range)}${ko ? ", 정수" : ", whole"} (${num(spec.default)})`;
    case "boolean":
      return `${code("true")} | ${code("false")} (${code(String(spec.default))})`;
    case "enum":
      return `${spec.options.map((o) => code(`"${o}"`)).join(" | ")} (${code(`"${spec.default}"`)})`;
    case "vec2":
      return `[x, y]${spec.range ? ` ${range(spec.range)}` : ""} ([${spec.default.map(num).join(", ")}])`;
    case "color":
      return `${ko ? "색 토큰 하나" : "one color token"} (${code(spec.default)})`;
    case "colors": {
      const count = `${spec.min ?? 1}–${spec.max ?? 8}`;
      return `${ko ? `색 토큰 ${count}개` : `${count} color tokens`} (${spec.default.map(code).join(", ")})`;
    }
    case "ramp": {
      const count = `${spec.min ?? 2}–${spec.max ?? 8}`;
      const stops = spec.default.map((s) => `${code(s.color)} ${ko ? "위치" : "at"} ${num(s.at)}`).join(", ");
      return `${ko ? `${code("{ color, at }")} 정지점 ${count}개` : `${count} stops of ${code("{ color, at }")}`} (${stops})`;
    }
    case "shape":
      return ko ? "같은 캔버스에 있는 shape 레이어의 `id`" : "the `id` of a shape layer in the same canvas";
  }
}

/** What the schema says about a prop beyond its value: bindings, recompiles, its own description. */
function propNotes(spec: PropSpec, lang: Lang): string[] {
  const ko = lang === "ko";
  const notes: string[] = [];
  const bindable = "bindable" in spec ? spec.bindable : undefined;
  if (bindable?.length) notes.push(`${ko ? "바인딩" : "binds"}: ${list(bindable.map(code))}`);
  if ("compileTime" in spec && spec.compileTime) notes.push(ko ? "컴파일 시점" : "compile-time");
  const crosses = "recompile" in spec ? spec.recompile?.crosses : undefined;
  if (crosses !== undefined) {
    notes.push(ko ? `${num(crosses)}에서는 꺼져 있어 비용이 없다. ${num(crosses)}을 넘나들면 다시 컴파일한다` : `off at ${num(crosses)}, where it costs nothing; crossing ${num(crosses)} recompiles`);
  }
  if (spec.showWhen) {
    const condition = `${code(spec.showWhen.prop)} = ${code(spec.showWhen.equals)}`;
    notes.push(ko ? `${condition}일 때 표시` : `shown when ${condition}`);
  }
  if (spec.description) notes.push(spec.description[lang]);
  return notes;
}

/** `levels={1}`, `shape="circle"`: a configuration as it is written on the layer. */
const config = (props: Readonly<Record<string, number | boolean | string>>) =>
  Object.entries(props)
    .map(([name, value]) => (typeof value === "string" ? `${name}="${value}"` : `${name}={${String(value)}}`))
    .join(" ");

/** The tier cell: the effect's tier, then each configuration that counts as a lower one in the page budget. */
function tierCell(def: EffectDefinition, lang: Lang): string {
  const lower = (def.budgetWhen ?? []).map((b) => (lang === "ko" ? `${code(config(b.props))}일 때 ${b.as}` : `${b.as} with ${code(config(b.props))}`));
  return [def.tier, ...lower].join("; ");
}

/** What an effect's schema says it depends on: a shape to read, items it installs with, the theme, the budget, a one-time CPU step. */
function dependencies(def: EffectDefinition, item: EffectItem, lang: Lang): string[] {
  const ko = lang === "ko";
  const lines: string[] = [];
  const shapes = Object.entries(def.props).filter(([, spec]) => spec.type === "shape").map(([name]) => code(name));
  const withItems = (item.registryDependencies ?? []).filter((d) => !BASE_ITEMS.has(d)).map(code);
  if (shapes.length && def.kind !== "shape") {
    lines.push(ko ? `shape 레이어를 읽는다: ${list(shapes)}에 그 레이어의 \`id\`를 준다. 없으면 그릴 윤곽이 없다.` : `Reads a shape layer: give ${list(shapes)} that layer's \`id\`. Without one there is no outline to draw on.`);
  }
  if (def.preprocess?.make) {
    lines.push(ko ? "CPU에서 필드 텍스처를 한 번 만들고 캐시한다(프레임마다가 아니다). 원본이 바뀌면 다시 만든다." : "Builds a field texture on the CPU once and caches it (not per frame); a changed source builds it again.");
  }
  if (def.themes?.light === "ink") {
    lines.push(ko ? "라이트 테마에서는 어둠 위의 빛 대신 종이 위의 잉크로 그린다. 두 테마의 페이지 모두에 쓸 수 있다." : "In a light theme it draws ink on paper instead of light on dark, so it works on a page in either theme.");
  } else if (def.themes?.light === "own") {
    lines.push(ko ? "라이트 테마에서는 이 효과만의 다른 그림을 그린다. 두 테마의 페이지 모두에 쓸 수 있다." : "In a light theme it draws another picture of its own, so it works on a page in either theme.");
  }
  for (const b of def.budgetWhen ?? []) {
    lines.push(
      ko
        ? `설정이 ${code(config(b.props))}일 때는 페이지 예산에서 ${b.as}로 센다(비용과 뷰포트당 T2 하나 규칙). 그릴 때는 ${def.tier} 그대로다.`
        : `With ${code(config(b.props))} it counts as ${b.as} in the page budget (its cost and the one-T2-layer-per-viewport rule); it still renders as ${def.tier}.`,
    );
  }
  if (withItems.length) lines.push(ko ? `함께 설치된다: ${list(withItems)}.` : `Installs with: ${list(withItems)}.`);
  return lines;
}

const describe = (item: { description: string; i18n?: { ko?: { description?: string } } }, def: EffectDefinition | undefined, lang: Lang) =>
  (def ? def.description[lang] : lang === "ko" ? (item.i18n?.ko?.description ?? item.description) : item.description).replace(/\|/g, "\\|");

function sorted(source: CatalogSource): CatalogSource["effects"] {
  const rank = (kind: string) => {
    const at = (KIND_ORDER as readonly string[]).indexOf(kind);
    return at < 0 ? KIND_ORDER.length : at;
  };
  return [...source.effects].sort((a, b) => rank(a.def.kind) - rank(b.def.kind) || a.def.name.localeCompare(b.def.name));
}

export function renderCatalog(lang: Lang, source: CatalogSource): string {
  const t = (key: keyof typeof L) => L[key][lang];
  const effects = sorted(source);
  const recipes = [...source.recipes].sort((a, b) => a.name.localeCompare(b.name));
  const out: string[] = [`# ${t("title")}`, "", `<!-- ${t("generated")} -->`, "", intro(lang, effects.length, recipes.length), ""];

  out.push(`## ${t("effects")}`, "");
  out.push(`| ${t("effect")} | ${t("kind")} | ${t("tier")} | ${t("passes")} | ${t("theme")} | ${t("mood")} | ${t("what")} |`, "| --- | --- | --- | ---: | --- | --- | --- |");
  for (const { def, item } of effects) {
    out.push(`| ${code(def.name)} | ${def.kind} | ${tierCell(def, lang)} | ${item.meta.effect.passes} | ${def.themes?.light ? code(def.themes.light) : t("none")} | ${def.mood.join(", ") || t("none")} | ${describe(item, def, lang)} |`);
  }
  out.push("");

  out.push(`## ${t("props")}`, "");
  for (const kind of KIND_ORDER) {
    const group = effects.filter((e) => e.def.kind === kind);
    if (!group.length) continue;
    out.push(`### ${KIND_HEADINGS[kind][lang]}`, "");
    for (const { def, item } of group) {
      out.push(`#### ${code(def.name)}`, "");
      out.push(`${code(`<${pascal(def.name)}>`)} · ${def.kind} · ${tierCell(def, lang)} · ${t("passes").toLowerCase()} ${item.meta.effect.passes}. ${describe(item, def, lang).replace(/\.$/, "")}.`, "");
      if (def.timeInputs?.length) {
        const inputs = list(def.timeInputs.map(code));
        out.push(lang === "ko" ? `이 레이어의 자동 재생을 멈추려면 ${inputs} 값을 모두 0으로 둔다.` : `Set all of ${inputs} to 0 to stop this layer's clock.`, "");
      }
      const props = Object.entries(def.props);
      if (!props.length) out.push(t("noProps"));
      for (const [name, spec] of props) {
        const notes = propNotes(spec, lang);
        out.push(`- ${code(name)}: ${propValue(spec, lang)}${notes.length ? `. ${notes.join("; ")}` : ""}`);
      }
      const deps = dependencies(def, item, lang);
      if (deps.length) out.push("", ...deps.map((d) => `- ${d}`));
      out.push("");
    }
  }

  out.push(`## ${t("recipes")}`, "");
  out.push(`| ${t("recipe")} | ${t("surface")} | ${t("weight")} | ${t("loops")} | ${t("scroll")} | ${t("needs")} | ${t("whatRecipe")} |`, "| --- | --- | --- | --- | --- | --- | --- |");
  for (const item of recipes) {
    const r = item.meta.recipe;
    out.push(`| ${code(item.name)} | ${r.surface} | ${r.weight} | ${r.loops ? t("yes") : t("no")} | ${r.scroll ? t("yes") : t("no")} | ${r.needs?.length ? r.needs.map(code).join(", ") : t("none")} | ${describe(item, undefined, lang)} |`);
  }
  out.push("");
  return out.join("\n");
}
