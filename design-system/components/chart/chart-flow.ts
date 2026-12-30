/** Convert stable keys to Recharts Sankey indices without mutating caller data. */
export function chartFlow<N extends { id: string; name: string }, L extends { source: string; target: string; value: number }>(
  nodes: readonly N[], links: readonly L[],
) {
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  if (index.size !== nodes.length) throw new Error("Duplicate flow node");
  const incoming = nodes.map(() => 0);
  const outgoing = nodes.map((): number[] => []);
  const edges = links.map(link => {
    const source = index.get(link.source);
    const target = index.get(link.target);
    if (source === undefined || target === undefined) throw new Error("Unknown flow node");
    if (!Number.isFinite(link.value) || link.value < 0) throw new Error("Invalid flow value");
    incoming[target]++;
    outgoing[source].push(target);
    return { ...link, source, target } as Omit<L, "source" | "target"> & { source: number; target: number };
  });
  const queue = incoming.flatMap((n, i) => n === 0 ? [i] : []);
  for (const i of queue) for (const next of outgoing[i]) {
    if (--incoming[next] === 0) queue.push(next);
  }
  if (queue.length !== nodes.length) throw new Error("Cyclic flow");
  return { nodes: nodes.map(node => ({ ...node })), links: edges };
}
