/**
 * Dashboard form controls. Built on Base UI so every control looks the same on every OS instead of
 * falling back to the browser's native select, checkbox, number spinner, color dialog and tooltip.
 */
import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Popover } from "@base-ui/react/popover";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { Tooltip } from "@base-ui/react/tooltip";
import { useT } from "./i18n.tsx";
import { changeChannels, changeOpacity, parseColor } from "./themeValues.ts";
import type { ColorValue } from "../server/colorValue.ts";

/** Arrow keys move within the tab list. Tab reaches the current panel in one step. */
export function moveEditorTab(event: KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]:enabled'));
  const current = tabs.findIndex(tab => tab === event.target);
  if (current < 0) return;
  let next: number;
  switch (event.key) {
    case "Home": next = 0; break;
    case "End": next = tabs.length - 1; break;
    case "ArrowLeft": next = (current + tabs.length - 1) % tabs.length; break;
    case "ArrowRight": next = (current + 1) % tabs.length; break;
    default: return;
  }
  event.preventDefault();
  if (current === next) return;
  tabs[next].focus();
  tabs[next].click();
}

/**
 * Where popups, tooltips and popovers mount. Only the fullscreen element is drawn while the browser is in
 * fullscreen, so a fullscreen area provides itself here; elsewhere popups go to the document body.
 */
export const PortalContainer = createContext<HTMLElement | null>(null);
const usePortalContainer = () => useContext(PortalContainer) ?? undefined;

export interface Option {
  label: string;
  value: string;
  swatch?: { color: string; scheme: string };
}

function Swatch({ value }: { value?: Option["swatch"] }) {
  return value ? <span aria-hidden="true" className="select-swatch" style={{ backgroundColor: value.color, colorScheme: value.scheme }} /> : null;
}
export interface OptionGroup {
  label: string;
  options: Option[];
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="m4.5 6 3.5 3.5L11.5 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Check = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
    <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// --- Select -------------------------------------------------------------------------------------

export function Select({
  value,
  onChange,
  label,
  options,
  groups,
  className,
  placeholder: placeholderProp,
  valueLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  options?: Option[];
  groups?: OptionGroup[];
  className?: string;
  placeholder?: string;
  /** Shorter text for the closed trigger than the option label (the list can say more). */
  valueLabel?: (value: string) => string;
}) {
  const portal = usePortalContainer();
  const t = useT().controls;
  const placeholder = placeholderProp ?? t.selectPlaceholder;
  const sections = groups ?? [{ label: "", options: options ?? [] }];
  const items = sections.flatMap((g) => g.options);
  const item = (o: Option) => (
    <BaseSelect.Item key={o.value} value={o.value} className="select-item">
      <span className="select-check">
        <BaseSelect.ItemIndicator render={<Check />} />
      </span>
      <Swatch value={o.swatch} />
      <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
    </BaseSelect.Item>
  );
  return (
    <BaseSelect.Root items={items} value={items.some((o) => o.value === value) ? value : null} onValueChange={(v) => v !== null && onChange(v as string)}>
      <BaseSelect.Trigger className={`select-trigger${className ? ` ${className}` : ""}`} aria-label={label}>
        <Swatch value={items.find(item => item.value === value)?.swatch} />
        <BaseSelect.Value className="select-value" placeholder={placeholder}>
          {valueLabel ? (v: unknown) => (v == null ? placeholder : valueLabel(String(v))) : undefined}
        </BaseSelect.Value>
        <BaseSelect.Icon className="select-icon">
          <Chevron />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal container={portal}>
        <BaseSelect.Positioner className="select-positioner" sideOffset={4} align="start" alignItemWithTrigger={false}>
          <BaseSelect.Popup className="select-popup">
            <BaseSelect.List>
              {sections.map((g) =>
                g.label ? (
                  <BaseSelect.Group key={g.label} className="select-group">
                    <BaseSelect.GroupLabel className="select-group-label">{g.label}</BaseSelect.GroupLabel>
                    {g.options.map(item)}
                  </BaseSelect.Group>
                ) : (
                  g.options.map(item)
                ),
              )}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

// --- Switch -------------------------------------------------------------------------------------

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <BaseSwitch.Root className="switch-root" checked={checked} onCheckedChange={(c) => onChange(c)} aria-label={label}>
      <BaseSwitch.Thumb className="switch-thumb" />
    </BaseSwitch.Root>
  );
}

// --- Number -------------------------------------------------------------------------------------

export function NumberInput({ value, onChange, label, min, max, step = 1, unit, errorId }: { errorId?: string; value: number; onChange: (value: number) => void; label: string; min?: number; max?: number; step?: number; unit?: string }) {
  const t = useT().controls;
  return (
    <BaseNumberField.Root value={value} min={min} max={max} step={step} onValueChange={(v) => v !== null && onChange(v)}>
      <BaseNumberField.Group className="number-field">
        <BaseNumberField.Decrement className="number-step" aria-label={t.decrease(label)}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path d="M2 5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Decrement>
        {/* Value and unit sit together in the middle; clicking the empty space around them edits the value. */}
        <span
          className="number-value"
          onMouseDown={(e) => {
            const input = e.currentTarget.querySelector("input");
            if (input && e.target !== input) {
              e.preventDefault();
              input.focus();
            }
          }}
        >
          <BaseNumberField.Input aria-invalid={errorId ? true : undefined} aria-describedby={errorId} className="number-input" aria-label={label} />
          {unit && <span className="number-unit">{unit}</span>}
        </span>
        <BaseNumberField.Increment className="number-step" aria-label={t.increase(label)}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path d="M2 5h6M5 2v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}

// --- Tooltip ------------------------------------------------------------------------------------

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <Tooltip.Provider delay={350}>{children}</Tooltip.Provider>;
}

/** Shows `content` on hover or focus of `children`. Without content it renders `children` as is. */
export function Hint({ content, children, side = "top" }: { content?: ReactNode; children: ReactElement; side?: "top" | "right" | "bottom" | "left" }) {
  const portal = usePortalContainer();
  if (!content) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal container={portal}>
        <Tooltip.Positioner side={side} sideOffset={6} className="tooltip-positioner">
          <Tooltip.Popup className="tooltip-popup">{content}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

// --- Color --------------------------------------------------------------------------------------

interface Hsv {
  h: number;
  s: number;
  v: number;
}

function hexToHsv(hex: string): Hsv | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return undefined;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return `#${[f(5), f(3), f(1)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Drag surface: reports the pointer position as 0–1 fractions of its box. */
function usePointerDrag(onMove: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const box = ref.current!.getBoundingClientRect();
    onMove(clamp((e.clientX - box.left) / box.width), clamp((e.clientY - box.top) / box.height));
  };
  return {
    ref,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      move(e);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
    },
  };
}

// --- Color values ---------------------------------------------------------------------------------

type Rgb = [number, number, number];

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;

function rgbToHsl([r, g, b]: Rgb): Rgb {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function hslToRgb([h, s, l]: Rgb): Rgb {
  const S = s / 100;
  const L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Naive device CMYK (no ICC profile): fine for finding a color, not for print proofs. */
function rgbToCmyk([r, g, b]: Rgb): [number, number, number, number] {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k >= 1) return [0, 0, 0, 100];
  const c = (1 - r / 255 - k) / (1 - k);
  const m = (1 - g / 255 - k) / (1 - k);
  const y = (1 - b / 255 - k) / (1 - k);
  return [c, m, y, k].map((v) => Math.round(v * 100)) as [number, number, number, number];
}

const cmykToRgb = ([c, m, y, k]: number[]): Rgb => [255 * (1 - c / 100) * (1 - k / 100), 255 * (1 - m / 100) * (1 - k / 100), 255 * (1 - y / 100) * (1 - k / 100)];

type ColorFormat = "hex" | "rgb" | "hsl" | "cmyk";
const FORMATS: { id: ColorFormat; label: string }[] = [
  { id: "hex", label: "HEX" },
  { id: "rgb", label: "RGB" },
  { id: "hsl", label: "HSL" },
  { id: "cmyk", label: "CMYK" },
];
const FORMAT_KEY = "pottery.color.format";

/**
 * A number field that keeps what is typed while it is being typed, commits every valid value right
 * away, and steps with the arrow keys (Shift for 10).
 */
function ChannelInput({ label, value, max, onCommit }: { label: string; value: number; max: number; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState<string>();
  const commit = (n: number) => onCommit(Math.min(max, Math.max(0, n)));
  return (
    <label className="channel">
      <input
        value={draft ?? String(value)}
        inputMode="numeric"
        aria-label={label}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= max) onCommit(n);
        }}
        onBlur={() => setDraft(undefined)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          setDraft(undefined);
          commit(value + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1));
        }}
      />
      <span>{label}</span>
    </label>
  );
}

function HexInput({ color, onCommit }: { color: ColorValue; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState<string>();
  // A six-digit edit passes through four digits. Only an explicit final alpha should replace the original.
  const initial = useRef(color);
  return (
    <label className="channel wide">
      <input
        value={draft ?? color.hex.toUpperCase()}
        spellCheck={false}
        aria-label="HEX"
        onFocus={(e) => { initial.current = color; e.currentTarget.select(); }}
        onChange={(e) => {
          setDraft(e.target.value);
          const raw = e.target.value.trim().replace(/^#?/, "#");
          const parsed = parseColor(raw);
          if (parsed) onCommit(raw.length === 5 || raw.length === 9 ? raw : changeChannels(initial.current, parsed.hex));
        }}
        onBlur={() => setDraft(undefined)}
      />
      <span>HEX</span>
    </label>
  );
}

function ColorInputs({ color, onEdit }: { color: ColorValue; onEdit: (value: string) => void }) {
  const hex = color.hex;
  const onChange = (next: string) => onEdit(changeChannels(color, next));
  const t = useT().controls;
  const [format, setFormat] = useState<ColorFormat>(() => {
    try {
      const saved = localStorage.getItem(FORMAT_KEY) as ColorFormat | null;
      return saved && FORMATS.some((f) => f.id === saved) ? saved : "hex";
    } catch {
      return "hex";
    }
  });
  const choose = (f: ColorFormat) => {
    setFormat(f);
    try {
      localStorage.setItem(FORMAT_KEY, f);
    } catch {
      // Not remembered without storage; the picker still works.
    }
  };
  const rgb = hexToRgb(hex);
  // HSL and CMYK lose information at their extremes (L=100 is white whatever the hue). Keep what was
  // typed for as long as the color is the one those values produced; an outside change re-derives them.
  const [typed, setTyped] = useState<{ format: ColorFormat; values: number[]; hex: string }>();
  const channelsFor = (f: ColorFormat, derive: () => number[]) => (typed && typed.format === f && typed.hex === hex ? typed.values : derive());
  const commitChannels = (f: ColorFormat, values: number[], toHex: (v: number[]) => string) => {
    const next = toHex(values);
    setTyped({ format: f, values, hex: next });
    onChange(next);
  };
  const eyeDropper = typeof window !== "undefined" && "EyeDropper" in window;
  const pick = async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
      const result = await new Ctor().open();
      if (/^#[0-9a-f]{6}$/i.test(result.sRGBHex)) onChange(result.sRGBHex.toLowerCase());
    } catch {
      // Cancelled with Esc.
    }
  };

  let fields;
  if (format === "hex") fields = <HexInput color={color} onCommit={onEdit} />;
  else if (format === "rgb")
    fields = (["R", "G", "B"] as const).map((label, i) => (
      <ChannelInput key={label} label={label} value={rgb[i]} max={255} onCommit={(n) => onChange(rgbToHex(rgb.map((c, j) => (j === i ? n : c)) as Rgb))} />
    ));
  else if (format === "hsl") {
    const hsl = channelsFor("hsl", () => rgbToHsl(rgb));
    fields = (["H", "S", "L"] as const).map((label, i) => (
      <ChannelInput key={label} label={label} value={hsl[i]} max={i === 0 ? 360 : 100} onCommit={(n) => commitChannels("hsl", hsl.map((c, j) => (j === i ? n : c)), (v) => rgbToHex(hslToRgb(v as Rgb)))} />
    ));
  } else {
    const cmyk = channelsFor("cmyk", () => rgbToCmyk(rgb));
    fields = (["C", "M", "Y", "K"] as const).map((label, i) => (
      <ChannelInput key={label} label={label} value={cmyk[i]} max={100} onCommit={(n) => commitChannels("cmyk", cmyk.map((c, j) => (j === i ? n : c)), (v) => rgbToHex(cmykToRgb(v)))} />
    ));
  }

  return (
    <div className="color-inputs">
      <div className="color-format">
        <div className="format-tabs" role="group" aria-label={t.colorFormat}>
          {FORMATS.map((f) => (
            <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => choose(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        {eyeDropper && (
          <button type="button" className="eyedropper" onClick={pick} aria-label={t.eyedropper} title={t.eyedropper}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m14.5 6.5 3 3M16 5l3 3a1.4 1.4 0 0 1 0 2l-1.5 1.5-5-5L14 5a1.4 1.4 0 0 1 2 0Z" />
              <path d="M12.5 6.5 5 14v3.5h3.5L16 10" />
              <path d="M3.5 20.5 5 19" />
            </svg>
          </button>
        )}
      </div>
      <div className="color-channels">{fields}</div>
      {format === "cmyk" && <p className="color-note">{t.cmykNote}</p>}
    </div>
  );
}

function ColorPicker({ color, onEdit, seed }: { color: ColorValue; onEdit: (value: string) => void; seed: boolean }) {
  const { controls: t, theme } = useT();
  const value = color.hex;
  const percent = Number((color.alpha * 100).toFixed(2)) + "%";
  const onChange = (hex: string) => onEdit(changeChannels(color, hex));
  // Keep hue while saturation or value is 0, where the hex alone cannot say which hue it was.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value)!);
  useEffect(() => {
    const next = hexToHsv(value);
    if (next && hsvToHex(next) !== hsvToHex(hsv)) setHsv(next.s && next.v ? next : { ...next, h: hsv.h });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const update = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };
  const area = usePointerDrag((x, y) => update({ ...hsv, s: x, v: 1 - y }));
  const hue = usePointerDrag((x) => update({ ...hsv, h: x * 360 }));
  const keys = (axis: "sv" | "h") => (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    if (axis === "h") update({ ...hsv, h: (hsv.h + (d[0] || d[1]) * 360 + 360) % 360 });
    else update({ ...hsv, s: clamp(hsv.s + d[0]), v: clamp(hsv.v + d[1]) });
  };
  return (
    <div className="picker">
      <div
        {...area}
        className="picker-area"
        style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
        role="slider"
        tabIndex={0}
        aria-label={t.saturationBrightness}
        aria-valuenow={Math.round(hsv.v * 100)}
        aria-valuetext={t.saturationBrightnessValue(Math.round(hsv.s * 100), Math.round(hsv.v * 100))}
        onKeyDown={keys("sv")}
      >
        <span className="picker-thumb" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex(hsv) }} />
      </div>
      <div
        {...hue}
        className="picker-hue"
        role="slider"
        tabIndex={0}
        aria-label={t.hue}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        onKeyDown={keys("h")}
      >
        <span className="picker-thumb" style={{ left: `${(hsv.h / 360) * 100}%`, top: "50%", background: `hsl(${hsv.h} 100% 50%)` }} />
      </div>
      <ColorInputs color={color} onEdit={onEdit} />
      {!seed && (
        <label className="picker-opacity">
          {theme.opacity}
          <input type="range" min={0} max={100} step={1} value={color.alpha * 100}
            aria-label={theme.opacity} aria-valuetext={percent}
            onChange={e => onEdit(changeOpacity(color, e.currentTarget.valueAsNumber / 100))} />
          <span aria-hidden>{percent}</span>
        </label>
      )}
    </div>
  );
}

export function ColorField({ value, onChange, label, errorId, seed = false }: { errorId?: string; value: string; onChange: (v: string) => void; label: string; seed?: boolean }) {
  const portal = usePortalContainer();
  const t = useT().controls;
  const color = seed && !value.startsWith("#") ? undefined : parseColor(value);
  return (
    <span className="color-field">
      <Popover.Root>
        <Popover.Trigger className="swatch-button" disabled={!color} aria-label={t.pickColor(label)}>
          {color && <span style={{ backgroundColor: color.source }} />}
        </Popover.Trigger>
        <Popover.Portal container={portal}>
          <Popover.Positioner side="bottom" align="start" sideOffset={6} className="popover-positioner">
            <Popover.Popup className="popover-popup color-popup" aria-label={t.pickColor(label)}>
              {color && <ColorPicker color={color} onEdit={onChange} seed={seed} />}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <input className="pill-input mono" value={value} spellCheck={false} aria-label={t.colorValue(label)} aria-invalid={errorId ? true : undefined} aria-describedby={errorId} onChange={(e) => onChange(e.target.value)} />
    </span>
  );
}
