/**
 * Dashboard form controls. Built on Base UI so every control looks the same on every OS instead of
 * falling back to the browser's native select, checkbox, number spinner, color dialog and tooltip.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Popover } from "@base-ui/react/popover";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { Tooltip } from "@base-ui/react/tooltip";

export interface Option {
  label: string;
  value: string;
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
  placeholder = "선택",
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
  const sections = groups ?? [{ label: "", options: options ?? [] }];
  const items = sections.flatMap((g) => g.options);
  const item = (o: Option) => (
    <BaseSelect.Item key={o.value} value={o.value} className="select-item">
      <span className="select-check">
        <BaseSelect.ItemIndicator render={<Check />} />
      </span>
      <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
    </BaseSelect.Item>
  );
  return (
    <BaseSelect.Root items={items} value={items.some((o) => o.value === value) ? value : null} onValueChange={(v) => v !== null && onChange(v as string)}>
      <BaseSelect.Trigger className={`select-trigger${className ? ` ${className}` : ""}`} aria-label={label}>
        <BaseSelect.Value className="select-value" placeholder={placeholder}>
          {valueLabel ? (v: unknown) => (v == null ? placeholder : valueLabel(String(v))) : undefined}
        </BaseSelect.Value>
        <BaseSelect.Icon className="select-icon">
          <Chevron />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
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

export function NumberInput({ value, onChange, label, min, max, step = 1, unit }: { value: number; onChange: (value: number) => void; label: string; min?: number; max?: number; step?: number; unit?: string }) {
  return (
    <BaseNumberField.Root value={value} min={min} max={max} step={step} onValueChange={(v) => v !== null && onChange(v)}>
      <BaseNumberField.Group className="number-field">
        <BaseNumberField.Decrement className="number-step" aria-label={`${label} 줄이기`}>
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
          <BaseNumberField.Input className="number-input" aria-label={label} />
          {unit && <span className="number-unit">{unit}</span>}
        </span>
        <BaseNumberField.Increment className="number-step" aria-label={`${label} 늘리기`}>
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
  if (!content) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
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

function ColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  // Keep hue while saturation or value is 0, where the hex alone cannot say which hue it was.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value) ?? { h: 0, s: 0, v: 0 });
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
        aria-label="채도와 명도"
        aria-valuetext={`채도 ${Math.round(hsv.s * 100)}%, 명도 ${Math.round(hsv.v * 100)}%`}
        onKeyDown={keys("sv")}
      >
        <span className="picker-thumb" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex(hsv) }} />
      </div>
      <div
        {...hue}
        className="picker-hue"
        role="slider"
        tabIndex={0}
        aria-label="색조"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        onKeyDown={keys("h")}
      >
        <span className="picker-thumb" style={{ left: `${(hsv.h / 360) * 100}%`, top: "50%", background: `hsl(${hsv.h} 100% 50%)` }} />
      </div>
    </div>
  );
}

export function ColorField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <span className="color-field">
      <Popover.Root>
        <Popover.Trigger className="swatch-button" style={{ background: value }} aria-label={`${label} 색 선택`} />
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="start" sideOffset={6} className="popover-positioner">
            <Popover.Popup className="popover-popup">
              <ColorPicker value={valid ? value : "#000000"} onChange={onChange} />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <input className="pill-input mono" value={value} spellCheck={false} aria-label={`${label} 값`} onChange={(e) => onChange(e.target.value)} />
    </span>
  );
}
