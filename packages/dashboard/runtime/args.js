// Derive controls from the unedited story. A value found in another story is
// evidence of its type, never a reason to invent a prop on this one.
export function storyControls(mod, story, overrides = {}) {
  const meta = mod.default ?? {};
  const base = { ...meta.args, ...story.args };
  const rules = { ...meta.argTypes, ...story.argTypes };
  const args = { ...base };
  const controls = [];
  if (story.render?.length === 0 && !Object.keys(story.argTypes ?? {}).length) return { args, controls };

  for (const key of new Set([...Object.keys(base), ...Object.keys(rules)])) {
    const value = base[key];
    const rule = rules[key];
    if (rule?.control === false || /^on[A-Z]/.test(key)) continue;
    const observed = [...new Set(Object.values(mod).map(s => s?.args?.[key]).filter(v => v !== undefined))];
    const simple = observed.every(v => typeof v === typeof value);
    const options = rule?.options ?? (simple && key !== "children" && observed.length > 1 &&
      observed.every(v => typeof v === "string" && /^[a-z][a-z0-9-]*$/.test(v)) ? observed : []);
    const choice = Array.isArray(options) && options.length && options.every(v => typeof v === "string" || Number.isFinite(v));
    const control = rule?.control?.type ?? rule?.control;
    const { min, max, step } = rule?.control ?? {};
    const number = Number.isFinite(value) && (simple || control === "number");
    const type = choice && (value === undefined || options.includes(value)) ? "select"
      : typeof value === "boolean" && (simple || control === "boolean") ? "boolean"
      : number ? "number"
      : typeof value === "string" && (control === "text" || (simple &&
        /^(children|title|name|description|label|placeholder|aria-label|emptyText|question|code|empty)$/.test(key))) ? "text"
      : "readonly";
    if (type === "readonly") continue;
    const next = overrides[key];
    const candidate = type === "select" ? options.find(v => String(v) === String(next)) : next;
    const valid = type === "select" ? candidate !== undefined
      : type === "number" ? Number.isFinite(next) && next >= (min ?? -Infinity) && next <= (max ?? Infinity)
      : typeof next === (type === "text" ? "string" : "boolean");
    if (valid) args[key] = candidate;
    controls.push({ key, type, value: args[key], initial: value, min, max, step,
      options: type === "select" ? options.map(String) : undefined });
  }
  return { args, controls };
}
