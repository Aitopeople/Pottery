/** Only affect enabled IDs in the caller's current scope. Preserve order and off-page picks. */
export function selectionScope(selected: readonly string[], options: readonly { value: string; disabled?: boolean }[]) {
  const ids = new Set(options.filter(o => !o.disabled).map(o => o.value));
  const active = new Set(selected);
  const count = [...ids].filter(id => active.has(id)).length;
  return {
    count, total: ids.size, mixed: count > 0 && count < ids.size, all: count > 0 && count === ids.size,
    set(checked: boolean) {
      return checked ? [...new Set([...selected, ...ids])] : selected.filter(id => !ids.has(id));
    },
  };
}
