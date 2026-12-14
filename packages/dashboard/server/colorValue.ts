/** The editable subset shared by the theme picker, shadow editor and draft validation. */
export type ColorValue = { hex: string; alpha: number; source: string };

export function parseColor(source: string): ColorValue | undefined {
  const value = source.trim();
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
    const hex = value.slice(1).toLowerCase();
    const full = hex.length <= 4 ? hex.split("").map(c => c + c).join("") : hex;
    return { hex: "#" + full.slice(0, 6), alpha: full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1, source };
  }
  const rgb = /^rgb\((\d{1,3}) (\d{1,3}) (\d{1,3})(?: \/ (0?\.\d+|[01]))?\)$/.exec(value);
  if (!rgb || rgb.slice(1, 4).some(v => Number(v) > 255)) return;
  return { hex: "#" + rgb.slice(1, 4).map(v => Number(v).toString(16).padStart(2, "0")).join(""), alpha: Number(rgb[4] ?? 1), source };
}
