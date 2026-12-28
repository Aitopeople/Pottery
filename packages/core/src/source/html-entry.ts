import { parse, type DefaultTreeAdapterMap } from "parse5";

/** Extract executable scripts without evaluating markup or treating comments as imports.
 * A base URL, import map or unresolvable script URL needs a bundler's resolver. */
export function htmlEntry(source: string): string | undefined {
  const pending: DefaultTreeAdapterMap["node"][] = [parse(source)];
  const scripts: string[] = [];
  for (const node of pending) {
    if ("childNodes" in node) pending.push(...node.childNodes);
    if (!("tagName" in node)) continue;
    const attr = (name: string) => node.attrs.find(a => a.name === name)?.value;
    if (node.tagName === "base" && attr("href") !== undefined) return;
    if (node.tagName !== "script") continue;
    const type = attr("type")?.trim().toLowerCase();
    if (type === "importmap") return;
    if (type && /^(?:application\/(?:ld\+)?json|text\/(?:plain|html))$/.test(type)) continue;
    const src = attr("src")?.trim();
    if (src === undefined) {
      scripts.push(node.childNodes.map(child => "value" in child ? child.value : "").join(""));
    } else if (!/^(?:https?:)?\/\//i.test(src)) {
      if (!src || /[\\%{}]/.test(src) || /^[\w-]+:/.test(src)) return;
      const path = /^(?:\/|\.\.?\/)/.test(src) ? src : "./" + src;
      scripts.push("import " + JSON.stringify(path));
    }
  }
  return scripts.join("\n;\n");
}
