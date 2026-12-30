interface Node { id: string; disabled?: boolean; children?: Node[] }
/** Apply the change only to loaded nodes. Both directions are opt-in. */
export function branchSelection(items: readonly Node[], selected: readonly string[], id: string, checked: boolean,
  options: { parents?: boolean; descendants?: boolean } = {}) {
  const next = new Set(selected);
  function visit(node: Node, inherited: boolean): boolean {
    if (node.disabled) return false;
    const here = node.id === id || inherited;
    if (here) {
      if (checked) next.add(node.id);
      else next.delete(node.id);
    }
    const children = node.children?.filter(c => !c.disabled) ?? [];
    let changed = false;
    for (const child of children) if (visit(child, here && !!options.descendants)) changed = true;
    if (changed && options.parents && !here) {
      if (children.every(c => next.has(c.id))) next.add(node.id);
      else next.delete(node.id);
    }
    return here || changed;
  }
  for (const root of items) visit(root, false);
  return [...next];
}
