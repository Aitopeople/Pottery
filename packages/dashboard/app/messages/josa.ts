import { isValidElement, type ReactNode } from "react";
// The file itself: the package's index pulls in code that needs Node.
import { josa, type Particle } from "../../../core/src/i18n/josa.ts";

export { josa };

const textOf = (node: ReactNode): string =>
  Array.isArray(node) ? node.map(textOf).join("") : isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : typeof node === "string" || typeof node === "number" ? String(node) : "";

/** The particle that follows a value drawn as an element: `<code>폼</code>` takes "을". */
export function particle(node: ReactNode, pair: Particle): string {
  const word = textOf(node);
  return josa(word, pair).slice(word.length);
}
