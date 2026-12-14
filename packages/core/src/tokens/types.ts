import type { ContentTranslations } from "../i18n/index.js";
import type { EditorOptions, TokenEditorRule } from "./editor.js";

/** Seed values that drive the whole scale. Stored in tokens/seeds.json. */
export type SeedsPatch = { [K in keyof Seeds]?: Seeds[K] extends object ? Partial<Seeds[K]> : Seeds[K] };

export interface Seeds {
  color: {
    neutral: string | { hue: number; chroma: number };
    primary: string;
    danger: string;
    warning: string;
    success: string;
    info: string;
    [name: string]: string | { hue: number; chroma: number };
  };
  font: { sans: string; mono: string };
  type: { base: number; ratio: number };
  space: { unit: number };
  shape: { radius: "square" | "medium" | "round" };
  density: "regular" | "compact";
}

/** A value for one color-scheme mode, or a single value used in every mode. */
export type ModeValue = string | { light: string; dark: string };

export interface TokenDefinition {
  $type: string;
  $value: ModeValue;
  $description?: string;
  $deprecated?: boolean | string;
  $extensions?: {
    pottery?: {
      editor?: EditorOptions;
      extendable?: boolean;
      replacement?: string;
      removeIn?: string;
      lineHeight?: string;
      /** Value used when the density seed is compact (component padding that tightens with control heights). */
      compact?: ModeValue;
      /**
       * Value under reduced motion (the `prefers-reduced-motion: reduce` media query, or `data-motion="reduce"`
       * on an ancestor). Movement tokens use it to fall back so components only fade.
       */
      reducedMotion?: string;
      contrast?: { against: string; min: number }[];
      /** Description in other languages; `$description` is the English text. */
      i18n?: ContentTranslations;
    };
  };
}

/** Nested DTCG-style groups. Leaves are TokenDefinition. */
export interface DefinitionGroup {
  [key: string]: DefinitionGroup | TokenDefinition | string | undefined;
}

/** Flat map of token path → value. Stored in tokens/overrides.json. */
export type Overrides = Record<string, ModeValue>;

export interface ResolvedToken {
  editor?: TokenEditorRule;
  /** Dotted path, e.g. "spacing.md". */
  path: string;
  type: string;
  /** CSS custom property, e.g. "--spacing-md". */
  cssVar: string;
  /** Tailwind namespace the variable lives in, e.g. "spacing". */
  namespace: string;
  /** Utility suffix, e.g. "md" for p-md, "surface-subtle" for bg-surface-subtle. */
  name: string;
  light: string;
  dark: string;
  /** The reference before resolution, e.g. "{space.4}". */
  ref?: ModeValue;
  description?: string;
  /** `description` in other languages (see `localized`). */
  i18n?: ContentTranslations;
  extendable: boolean;
  deprecated?: boolean | string;
  replacement?: string;
  /** True when overrides.json set this token. */
  overridden: boolean;
  /** Line height paired with a text size token. */
  lineHeight?: string;
  /** Value under reduced motion, emitted in a media query and under `[data-motion="reduce"]`. */
  reducedMotion?: string;
  /** Component tokens only: the `data-slot` of the element that declares the variable. */
  slot?: string;
}

export interface PrimitiveToken {
  path: string;
  cssVar: string;
  value: string;
  overridden: boolean;
}

export interface TokenSet {
  primitives: PrimitiveToken[];
  semantic: ResolvedToken[];
  contrast: ContrastResult[];
}

export interface ContrastResult {
  foreground: string;
  background: string;
  mode: "light" | "dark";
  ratio: number;
  required: number;
  pass: boolean;
}
