// Keep the compact controls lossless. Other CSS stays in the multiline editor.
export type ShadowColor = { hex: string; alpha: number; source: string };
export type ShadowValue = {
  x: number; y: number; blur: number; spread: number; inset: boolean;
  light: ShadowColor; dark: ShadowColor;
};

function color(source: string): ShadowColor | undefined {
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(source)) {
    const hex = source.length < 6 ? source.slice(1).split("").map(x => x + x).join("") : source.slice(1);
    return { hex: "#" + hex.slice(0, 6), alpha: hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1, source };
  }
  const rgb = /^rgb\((\d{1,3}) (\d{1,3}) (\d{1,3})(?: \/ (0?\.\d+|[01]))?\)$/.exec(source);
  if (!rgb || rgb.slice(1, 4).some(v => Number(v) > 255)) return;
  return { hex: "#" + rgb.slice(1, 4).map(v => Number(v).toString(16).padStart(2, "0")).join(""), alpha: Number(rgb[4] ?? 1), source };
}

export function parseShadow(raw: string): ShadowValue | undefined {
  const match = /^(inset\s+)?((?:(?:0|-?\d+(?:\.\d+)?px)\s+){2,4})(.+)$/.exec(raw.trim());
  if (!match) return;
  const [x, y, blur = 0, spread = 0] = match[2].trim().split(/\s+/).map(parseFloat);
  if (blur < 0 || ![x, y, blur, spread].every(Number.isFinite)) return;
  const modes = /^light-dark\(([^,]+),\s*([^,]+)\)$/i.exec(match[3]);
  const light = color(modes?.[1] ?? match[3]);
  const dark = color(modes?.[2] ?? match[3]);
  if (light && dark) return { x, y, blur, spread, inset: !!match[1], light, dark };
}

export function shadowColor(hex: string, alpha: number): ShadowColor {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return { hex, alpha, source: "rgb(" + channels.join(" ") + " / " + Number(alpha.toFixed(6)) + ")" };
}

export function formatShadow(s: ShadowValue): string {
  const lengths = [s.x, s.y, s.blur];
  if (s.spread) lengths.push(s.spread);
  const tint = s.light.source === s.dark.source ? s.light.source : "light-dark(" + s.light.source + ", " + s.dark.source + ")";
  return (s.inset ? "inset " : "") + lengths.map(v => v ? v + "px" : "0").join(" ") + " " + tint;
}

// A comma in a quoted family name is part of the name, not a separator.
export function fontStack(raw: string): string[] | undefined {
  const stack = raw.match(/"[^"\\;{}\n\r]+"|'[^'\\;{}\n\r]+'|[^"',\\;{}\n\r]+|,/g);
  if (!stack || stack.join("") !== raw) return;
  const items = stack.map(s => s.trim()).filter(Boolean);
  if (!items.length || items.length % 2 === 0 || items.some((item, i) =>
    i % 2 ? item !== "," : !/^(?:"[^"]+"|'[^']+'|[\p{L}\w -]+)$/u.test(item))) return;
  return items.filter((_, i) => i % 2 === 0);
}

export const familyName = (item: string) => item.replace(/^(['"])(.*)\1$/, "$2");

export function newFamily(input: string) {
  const name = input.trim();
  if (!name || /[;{}\\\n\r]/.test(name)) return;
  if (/^"[^"]+"$|^'[^']+'$/.test(name) || /^-?[\p{L}_][\p{L}\w-]*$/u.test(name)) return name;
  if (/[",]/.test(name)) return;
  return '"' + name + '"';
}
