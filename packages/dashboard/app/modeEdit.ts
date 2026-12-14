import type { Edits, ResolvedToken } from "./api.ts";

type Edit = Edits[string] | undefined;
type Mode = "light" | "dark";

const pick = (value: Edit, mode: Mode) => typeof value === "string" ? value : value?.[mode];

export function modeFields(token: ResolvedToken, current: ResolvedToken, edit: Edit) {
  const original = current.editor?.original ?? token.ref;
  const base = (mode: Mode) => pick(original, mode) ?? token[mode];
  const saved = (mode: Mode) => token.overridden ? pick(token.ref, mode) ?? token[mode] : base(mode);
  const raw = (mode: Mode) => edit === null ? base(mode) : pick(edit, mode) ?? saved(mode);
  const display = (mode: Mode) => {
    const value = pick(edit, mode);
    return value == null || /^\{[^}]+\}$/.test(value) ? current[mode] : value;
  };
  function change(mode: Mode, value: string | null): Edit {
    // Keep the other side's *expression*, even for single references shared by both modes.
    const next = { light: raw("light"), dark: raw("dark") };
    next[mode] = value === null ? base(mode) : value === token[mode] ? saved(mode) : value;
    if (next.light === saved("light") && next.dark === saved("dark")) return undefined;
    if (next.light === base("light") && next.dark === base("dark")) return token.overridden ? null : undefined;
    return next;
  }
  return { raw, display, change, base };
}
