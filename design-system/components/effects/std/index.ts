import { color } from "./color";
import { composite } from "./composite";
import { coord } from "./coord";
import { COSTS } from "./costs";
import { finish } from "./finish";
import type { ChunkSource, ExampleKind, Text } from "./glsl";
import { noise } from "./noise";
import { pattern } from "./pattern";
import { sdf } from "./sdf";

export { glsl, type ExampleKind, type Text } from "./glsl";

/** The standard chunks an effect may name in `uses`: `<group>.<name>`, as in the contract's table. */
export type ChunkId =
  | "coord.fit" | "coord.aspect" | "coord.rotate2" | "coord.polar" | "coord.perspective"
  | "noise.hash" | "noise.ign" | "noise.value2" | "noise.simplex2" | "noise.perlin3" | "noise.fbm"
  | "noise.warp1" | "noise.warp2" | "noise.voronoi"
  | "pattern.idwPoints" | "pattern.ribbon" | "pattern.polarRays" | "pattern.metaball" | "pattern.triWarp"
  | "pattern.hashCells" | "pattern.curveGlow"
  | "sdf.circle" | "sdf.ring" | "sdf.arc" | "sdf.box" | "sdf.roundedBox" | "sdf.capsule" | "sdf.smin"
  | "sdf.aastep" | "sdf.capsuleTrail"
  | "color.oklab" | "color.ramp" | "color.cosinePalette" | "color.hueRotate" | "color.blend"
  | "finish.tonemap" | "finish.dither" | "finish.grain" | "finish.bayer" | "finish.halftoneCell"
  | "finish.vignette" | "finish.edgeFade" | "finish.applyReveal"
  | "composite.mipBloom" | "composite.bicubicUp" | "composite.encodeHdr8";

/** What `REFERENCE.md` is generated from. */
export interface ChunkDoc {
  summary: Text;
  /** GLSL prototypes of what the chunk declares for callers. */
  signatures: string[];
  params: { name: string; range: string; text: Text }[];
  returns: { range: string; text: Text };
  cost: {
    /** What the cost is made of. */
    ops: Text;
    /** Mean ms per frame of `example` on SwiftShader at 1280×720 (see `costs.ts`). */
    ms: number;
    /** `ms` divided by a flat gradient's in the same run (= 1). */
    relative: number;
  };
  example: { kind: ExampleKind; glsl: string };
  mistakes: Text[];
  tier?: Text;
  credit?: string;
}

export interface Chunk {
  /** GLSL ES 3.00 declarations; every global is named `<group>_<name>` (constants `<GROUP>_<NAME>`). */
  glsl: string;
  /** Chunks this one calls. The compiler includes them first. */
  deps: ChunkId[];
  doc: ChunkDoc;
}

const SOURCES: Record<ChunkId, ChunkSource<ChunkId>> = { ...coord, ...noise, ...pattern, ...sdf, ...color, ...finish, ...composite };

function build(id: ChunkId, source: ChunkSource<ChunkId>): Chunk {
  const { ops, ...doc } = source.doc;
  return { glsl: source.glsl.trim(), deps: source.deps, doc: { ...doc, cost: { ops, ...COSTS[id] } } };
}

/** Every standard chunk by id. */
export const STD = Object.fromEntries(
  (Object.keys(SOURCES) as ChunkId[]).map((id) => [id, build(id, SOURCES[id])]),
) as Record<ChunkId, Chunk>;

export const CHUNK_IDS = Object.keys(STD) as ChunkId[];

export function isChunkId(value: string): value is ChunkId {
  return Object.hasOwn(STD, value);
}

/**
 * The given chunks and everything they depend on, each once, dependencies first. The order is stable:
 * for the same set of ids it is always the same, whatever order they were given in.
 */
export function chunkOrder(ids: Iterable<string>): ChunkId[] {
  const order: ChunkId[] = [];
  const state = new Map<ChunkId, "visiting" | "done">();
  const visit = (id: string, path: string[]) => {
    if (!isChunkId(id)) throw new Error(`Unknown standard chunk "${id}"${path.length ? ` (needed by ${path.at(-1)})` : ""}.`);
    const s = state.get(id);
    if (s === "done") return;
    if (s === "visiting") throw new Error(`Standard chunks depend on each other in a cycle: ${[...path, id].join(" → ")}.`);
    state.set(id, "visiting");
    for (const dep of STD[id].deps) visit(dep, [...path, id]);
    state.set(id, "done");
    order.push(id);
  };
  for (const id of [...ids].sort()) visit(id, []);
  return order;
}

/** The GLSL of the given chunks and their dependencies, in order, ready to paste above an effect. */
export function chunkSource(ids: Iterable<string>): string {
  return chunkOrder(ids)
    .map((id) => `// std: ${id}\n${STD[id].glsl}`)
    .join("\n\n");
}

const DECLARATION = /^(?:const\s+)?(?:float|int|uint|bool|[iu]?vec[234]|mat[234])\s+([A-Za-z_]\w*)\s*[([=]/gm;

/** The global names (functions and constants) a chunk declares. */
export function chunkSymbols(id: ChunkId): string[] {
  return [...new Set([...STD[id].glsl.matchAll(DECLARATION)].map((m) => m[1]))];
}

let symbolIndex: Map<string, ChunkId> | undefined;

/**
 * The chunks whose names appear in some GLSL, e.g. an effect's source: for checking `uses` and for
 * telling an author which chunk a name belongs to.
 */
export function chunksCalledBy(source: string): ChunkId[] {
  if (!symbolIndex) {
    symbolIndex = new Map();
    for (const id of CHUNK_IDS) for (const name of chunkSymbols(id)) symbolIndex.set(name, id);
  }
  const found = new Set<ChunkId>();
  for (const [name] of source.matchAll(/\b(?:coord|noise|pattern|sdf|color|finish|composite|COORD|NOISE|COLOR|FINISH)_\w+/g)) {
    const id = symbolIndex.get(name);
    if (id) found.add(id);
  }
  return [...found].sort();
}
