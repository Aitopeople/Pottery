import { useChartUpdate } from "./chart-update";

/** Resolve each stable ID within its parent. A missing branch falls back to its closest visible ancestor. */
export function useChartDrill<T extends { id: string; children?: readonly T[] }>(root: T, options: {
  path?: readonly string[];
  onChange?: (path: string[]) => void;
} = {}) {
  const [current, update] = useChartUpdate<readonly string[], string[]>([], options.path, options.onChange);
  function resolve(ids: readonly string[]) {
    const trail = [root];
    let node = root;
    for (const id of ids) {
      const child: T | undefined = node.children?.find(n => n.id === id);
      if (!child?.children?.length) break;
      trail.push(child);
      node = child;
    }
    return { node, trail, path: trail.slice(1).map(n => n.id) };
  }
  return {
    ...resolve(current),
    enter: (id: string) => update(previous => {
      const { node, path } = resolve(previous);
      if (node.children?.some(n => n.id === id && n.children?.length)) return [...path, id];
    }),
    up: () => update(previous => resolve(previous).path.slice(0, -1)),
    reset: () => update(() => []),
  };
}
