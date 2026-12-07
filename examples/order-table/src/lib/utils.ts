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
