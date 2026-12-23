/**
 * Tag for GLSL source in template literals. It returns the text unchanged; it exists so editors
 * highlight the GLSL and so a reader sees at a glance which strings are shader code.
 */
export const glsl = (strings: TemplateStringsArray, ...values: unknown[]): string => String.raw({ raw: strings }, ...values);

/** A chunk as each group file writes it. Its documentation is in `docs.ts`, which is not installed. */
export interface ChunkSource<Id extends string = string> {
  /** Chunks this one calls. */
  deps: Id[];
  glsl: string;
}
