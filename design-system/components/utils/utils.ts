export type ClassValue = string | number | null | undefined | false | ClassValue[] | Record<string, unknown>;

/** Join class values. Later classes are appended; the design system avoids conflicting utilities instead of merging them. */
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const walk = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string" || typeof value === "number") out.push(String(value));
    else if (Array.isArray(value)) value.forEach(walk);
    else for (const [key, on] of Object.entries(value)) if (on) out.push(key);
  };
  inputs.forEach(walk);
  return out.join(" ");
}

/**
 * True while an input method (Korean, Japanese, Chinese …) is composing text. The Enter that commits a
 * composition must not also submit, pick or send: `if (event.key === "Enter" && isComposing(event)) return;`.
 * Reads the event's `isComposing`, and `keyCode` 229, which Safari sends on the keydown that follows
 * `compositionend`. Takes a React or a native keyboard event.
 */
export function isComposing(event: { nativeEvent?: unknown; isComposing?: boolean; keyCode?: number }): boolean {
  const native = (event.nativeEvent ?? event) as { isComposing?: boolean; keyCode?: number };
  return native.isComposing === true || native.keyCode === 229;
}
