export interface LookLayer {
  name: string;
  props: Record<string, unknown>;
}
export interface Look {
  look: string;
  layers: LookLayer[];
  cells: string[];
}

/** Rows of the first table under a `## <heading>`, as cells. */
function table(markdown: string, heading: string): string[][] {
  const section = markdown.split(/^## /m).find((s) => s.startsWith(`${heading}\n`));
  if (!section) throw new Error(`no "## ${heading}" section`);
  return section
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map((l) => l.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim()));
}

/**
 * A layers cell: `` `flow-field` (`levels={2}`), `gradient-map`, `grain` ``. Each layer is an effect name in
 * backticks, then its props in one more pair when it sets any: `name={json}` or `name="text"`.
 */
function parseLayers(cell: string): LookLayer[] {
  return [...cell.matchAll(/`([a-z][a-z0-9-]*)`(?:\s*\(`([^`]*)`\))?/g)].map((m) => ({
    name: m[1],
    props: Object.fromEntries([...(m[2] ?? "").matchAll(/(\w+)=(?:\{([^}]*)\}|"([^"]*)")/g)].map((p) => [p[1], p[2] !== undefined ? JSON.parse(p[2]) : p[3]])),
  }));
}

export function parseLooks(markdown: string, heading: string, layersColumn: number): Look[] {
  return table(markdown, heading).map((cells) => ({ look: cells[0], layers: parseLayers(cells[layersColumn]), cells }));
}
