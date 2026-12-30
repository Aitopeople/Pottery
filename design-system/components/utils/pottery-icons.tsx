import * as React from "react";

/** Keys describe a glyph, never the library supplying its replacement. */
export type PotteryIconName =
  | "zoomIn" | "zoomOut" | "reset"
  | "search" | "filter" | "close" | "add" | "subtract" | "check" | "dot"
  | "up" | "down" | "left" | "right" | "select" | "sort" | "sortAsc" | "sortDesc"
  | "play" | "pause" | "stop" | "edit" | "grip" | "bookmark" | "menu"
  | "showPassword" | "hidePassword" | "calendar" | "clock" | "file"
  | "bell" | "pending" | "info" | "warning" | "error" | "progress" | "loading";

export interface PotteryGlyphProps {
  size: number;
  strokeWidth: number;
  className?: string;
  fill?: string;
  "aria-hidden": true;
}
type Glyph = React.ComponentType<PotteryGlyphProps>;
type Overrides = Partial<Record<PotteryIconName, Glyph>>;
const Icons = React.createContext<Overrides>({});

/** Scope overrides to one control, a section or the whole product. */
export function PotteryIcons({ icons, children }: { icons: Overrides; children: React.ReactNode }) {
  const parent = React.useContext(Icons);
  const value = React.useMemo(() => ({ ...parent, ...icons }), [parent, icons]);
  return <Icons.Provider value={value}>{children}</Icons.Provider>;
}

const sizes = {
  sm: [12, "size-icon-sm"], md: [16, "size-icon-md"], lg: [20, "size-icon-lg"], xl: [24, "size-icon-xl"],
} as const;

/** Pass the default at its call site so unused icons stay out of the bundle. */
export function PotteryIcon({ name, glyph, size = "md", className, filled, unstyled }: {
  name: PotteryIconName; glyph: Glyph; size?: keyof typeof sizes | number;
  className?: string; filled?: boolean; unstyled?: boolean;
}) {
  const override = React.useContext(Icons)[name];
  const Component = override ?? glyph;
  const [pixels, token] = typeof size === "number" ? [size, undefined] : sizes[size];
  return <Component size={pixels} strokeWidth={filled || pixels <= 0 ? 1.5 : 36 / pixels} aria-hidden
    fill={filled ? "currentColor" : "none"}
    className={unstyled || !token ? className : className ? token + " " + className : token}
    data-pottery-icon={name} data-pottery-source={override ? "custom" : "lucide"} />;
}
