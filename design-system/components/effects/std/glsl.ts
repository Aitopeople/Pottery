/**
 * Tag for GLSL source in template literals. It returns the text unchanged; it exists so editors
 * highlight the GLSL and so a reader sees at a glance which strings are shader code.
 */
export const glsl = (strings: TemplateStringsArray, ...values: unknown[]): string => String.raw({ raw: strings }, ...values);

/** A sentence in both languages the docs are written in. */
export interface Text {
  en: string;
  ko: string;
}

/** The layer kind an example is written as, so tests and the cost probe can wrap it in a shader. */
export type ExampleKind = "generator" | "pointwise" | "gather" | "shape";

/** Everything about a chunk except its measured cost, as each group file writes it. */
export interface ChunkSource<Id extends string = string> {
  deps: Id[];
  glsl: string;
  doc: {
    summary: Text;
    /** GLSL prototypes of what the chunk declares for callers, one per function or constant. */
    signatures: string[];
    params: { name: string; range: string; text: Text }[];
    returns: { range: string; text: Text };
    /** What the cost is made of, e.g. "4 hashes and a quintic blend". */
    ops: Text;
    /**
     * The body of `effect` for `kind`. Tests compile and render every example, and the cost probe
     * measures it, so it shows typical arguments. Other chunks it calls are found by their names.
     */
    example: { kind: ExampleKind; glsl: string };
    mistakes: Text[];
    /** A rule about where the chunk may run, e.g. "T2 fields only". */
    tier?: Text;
    /** Where the technique comes from, and the license of anything taken. */
    credit?: string;
  };
}
