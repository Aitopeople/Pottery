interface Branch {
  name: string;
  value?: number;
  fill?: string;
  children?: readonly Branch[];
}
interface Total extends Branch {
  value: number;
  children?: Total[];
}

/** Recompute every parent from its leaves, even when an input total is stale. */
export function chartHierarchy(root: Branch): Total {
  const ancestors = new Set<Branch>();
  function visit(node: Branch): Total {
    if (ancestors.has(node)) throw new Error("Cyclic hierarchy");
    ancestors.add(node);
    const children = node.children?.map(visit);
    ancestors.delete(node);
    const value = children?.length ? children.reduce((n, child) => n + child.value, 0) : node.value;
    if (value == null || !Number.isFinite(value) || value < 0) throw new Error("Invalid hierarchy value");
    return { ...node, children, value };
  }
  return visit(root);
}
