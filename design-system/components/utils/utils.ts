export type ClassValue = string | number | null | undefined | false | ClassValue[] | Record<string, unknown>;

// The layout a caller may set on a component: size, margin and place in a flex or grid row. Each key names
// what it replaces besides itself, so a later `m-0` also drops an earlier `mt-md`.
const LAYOUT: Record<string, string[]> = {
  size: ["w", "h"],
  m: ["mx", "my", "mt", "mr", "mb", "ml", "ms", "me"],
  mx: ["mr", "ml", "ms", "me"],
  my: ["mt", "mb"],
};
const LAYOUT_CLASS = /^((?:(?:[^\s[\]():]|\[[^\]]*\]|\([^)]*\))+:)*)(!?)-?(min-w|max-w|min-h|max-h|size|basis|grow|shrink|self|order|w|h|m[xytrblse]?)(?:-|!?$)/;

/** Keep the last class of each layout property under the same variants: Tailwind orders its stylesheet, not the class list. */
function lastLayoutWins(classes: string[]): string[] {
  const set = new Set<string>();
  return classes.filter(Boolean).reduceRight<string[]>((kept, cls) => {
    const match = LAYOUT_CLASS.exec(cls);
    if (match) {
      const scope = match[1]! + (match[2] || cls.endsWith("!") ? "!" : "");
      const property = match[3]!;
      if (set.has(scope + property)) return kept;
      for (const name of [property, ...(LAYOUT[property] ?? [])]) set.add(scope + name);
    }
    kept.unshift(cls);
    return kept;
  }, []);
}

/**
 * Join class values. For layout (width, height, margin, flex and grid placement) a later class replaces an
 * earlier one, so `className="w-[10rem]"` beats a component's own `w-full`. Color, type, padding and other
 * looks are joined as they are: components offer props for those.
 */
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const walk = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string" || typeof value === "number") out.push(String(value));
    else if (Array.isArray(value)) value.forEach(walk);
    else for (const [key, on] of Object.entries(value)) if (on) out.push(key);
  };
  inputs.forEach(walk);
  const joined = out.join(" ");
  return out.length > 1 ? lastLayoutWins(joined.split(/\s+/)).join(" ") : joined;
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

/**
 * Keep the focused control visible if the panel or the text changes size after
 * native focus scrolling. Never move the document, or chase a deliberate scroll.
 */
export function revealPanelFocus({ currentTarget: panel, target }: { currentTarget: HTMLElement; target: EventTarget }) {
  const win = panel.ownerDocument.defaultView;
  if (!win || !(target instanceof win.Element) || target === panel || !panel.contains(target)) return;
  const view = win;
  const control = target;

  let frame = 0;
  const observer = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(schedule) : undefined;
  function stop() {
    observer?.disconnect();
    view.cancelAnimationFrame(frame);
    control.removeEventListener("blur", stop);
  }
  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(reveal);
  }
  function reveal() {
    frame = 0;
    if (!panel.isConnected || !panel.contains(control) || !control.matches(":focus")) return stop();
    if (!control.matches(":focus-visible") || panel.scrollHeight <= panel.clientHeight) return;
    const rect = control.getBoundingClientRect();
    // Hidden focus guards and controls awaiting layout have no visible box to center.
    if (rect.height <= 1 || rect.width <= 1) return;
    let { top, bottom } = panel.getBoundingClientRect();
    for (const bar of panel.querySelectorAll<HTMLElement>("[data-dialog-edge]")) {
      if (bar.contains(control) || view.getComputedStyle(bar).position !== "sticky") continue;
      const edge = bar.getBoundingClientRect();
      if (bar.dataset.dialogEdge === "top") top = Math.max(top, edge.bottom);
      else bottom = Math.min(bottom, edge.top);
    }
    const style = view.getComputedStyle(control);
    const ring = Math.max(0, (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0));
    if (rect.top - ring >= top && rect.bottom + ring <= bottom) return;
    const space = bottom - top;
    if (space > 0) panel.scrollTop += rect.top - top - Math.max(ring, (space - rect.height) / 2);
  }

  control.addEventListener("blur", stop, { once: true });
  observer?.observe(panel);
  observer?.observe(control);
  schedule();
}
