// Keep the compact controls lossless. Other CSS stays in the multiline editor.
import { parseColor, type ColorValue } from "../server/colorValue.ts";
export { parseColor };
export type ShadowColor = ColorValue;
export type ShadowValue = {
  x: number; y: number; blur: number; spread: number; inset: boolean;
  light: ShadowColor; dark: ShadowColor;
};

function channels(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}

export function changeChannels(color: ColorValue, hex: string) {
  if (color.hex === hex.toLowerCase()) return color.source;
  const raw = color.source.trim();
  // Preserve the original decimal or byte. Converting an alpha byte to a percentage loses precision.
  if (raw.startsWith("rgb(")) return raw.replace(/^rgb\(\d+ \d+ \d+/, "rgb(" + channels(hex));
  return hex + (raw.length === 5 ? raw.slice(-1).repeat(2) : raw.slice(7));
}

export function changeOpacity(color: ColorValue, alpha: number) {
  return color.alpha === alpha ? color.source : shadowColor(color.hex, alpha).source;
}

export function parseShadow(raw: string): ShadowValue | undefined {
  const match = /^(inset\s+)?((?:(?:0|-?\d+(?:\.\d+)?px)\s+){2,4})(.+)$/.exec(raw.trim());
  if (!match) return;
  const [x, y, blur = 0, spread = 0] = match[2].trim().split(/\s+/).map(parseFloat);
  if (blur < 0 || ![x, y, blur, spread].every(Number.isFinite)) return;
  const modes = /^light-dark\(([^,]+),\s*([^,]+)\)$/i.exec(match[3]);
  const light = parseColor(modes?.[1] ?? match[3]);
  const dark = parseColor(modes?.[2] ?? match[3]);
  if (light && dark) return { x, y, blur, spread, inset: !!match[1], light, dark };
}

export function shadowColor(hex: string, alpha: number): ShadowColor {
  return { hex, alpha, source: "rgb(" + channels(hex) + " / " + Number(alpha.toFixed(6)) + ")" };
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
