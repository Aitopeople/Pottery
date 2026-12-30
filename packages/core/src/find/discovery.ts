/** Shared by the CLI and browser. Never index examples, tests or usage evidence as features. */
export interface DiscoveryTarget {
  id: string;
  exports: string[];
  search?: string[];
}
export function searchKey(text: string) {
  return text.normalize("NFC").toLowerCase().replace(/[\s_-]+/g, "");
}

/** Only an explicit phrase, a stable id or an unambiguous export selects a specific capability. */
export function targetFor(targets: DiscoveryTarget[] | undefined, query: string, symbol?: string) {
  if (!targets?.length) return;
  const key = searchKey(query);
  if (!key) return;
  const literal = targets.find(t => t.id === query.trim());
  if (literal) return literal;
  const owners = targets.filter(t => t.exports.some(name => name.toLowerCase() === query.trim().toLowerCase()));
  if (owners.length) return owners.length === 1 ? owners[0] : undefined;
  const byPhrase = targets.filter(t => t.search?.some(alias => searchKey(alias) === key));
  if (byPhrase.length) return byPhrase.length === 1 ? byPhrase[0] : undefined;
  if (!symbol) return;
  const byRole = targets.filter(t => t.exports.includes(symbol));
  return byRole.length === 1 ? byRole[0] : undefined;
}
