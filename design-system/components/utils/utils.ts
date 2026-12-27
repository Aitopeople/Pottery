export type ClassValue = string | number | null | undefined | false | ClassValue[] | Record<string, unknown>;

// Only merge known property families. Keep arbitrary selectors, responsive scopes,
// importance and unrelated utilities (such as a background image and its color) independent.
const COVERS: Record<string, string[]> = {
  size: ["w", "h"],
  "flex-shorthand": ["grow", "shrink", "basis"],
  "place-items": ["items", "justify-items"],
  "place-self": ["self", "justify-self"],
  m: ["mx", "my", "mt", "mr", "mb", "ml", "ms", "me"],
  mx: ["mr", "ml"], my: ["mt", "mb"],
  p: ["px", "py", "pt", "pr", "pb", "pl", "ps", "pe"],
  px: ["pr", "pl"], py: ["pt", "pb"],
  gap: ["gap-x", "gap-y"],
  rounded: ["t", "r", "b", "l", "s", "e", "tl", "tr", "br", "bl", "ss", "se", "es", "ee"].map(s => "rounded-" + s),
};

function propertyOf(u: string) {
  if (/^(block|inline|inline-block|flex|inline-flex|grid|inline-grid|flow-root|contents|hidden|table|inline-table|list-item)$/.test(u)) return "display";
  if (/^flex-(row|col)(-reverse)?$/.test(u)) return "direction";
  if (/^flex-(wrap|wrap-reverse|nowrap)$/.test(u)) return "wrap";
  if (/^flex-(auto|initial|none|\d+)$/.test(u)) return "flex-shorthand";
  if (/^font-\[(?:number:)?\d+\]$/.test(u)) return "weight";
  if (/^col-(?:span-|auto$|\[|\()/.test(u)) return "grid-column";
  const layout = /^(items|justify-items|justify-self|justify|place-items|place-self|grid-cols|grid-rows|auto-cols|auto-rows)-/.exec(u);
  if (layout) return layout[1];
  const simple = /^(min-w|max-w|min-h|max-h|size|basis|grow|shrink|self|order|w|h|[mp][xytrblse]?|gap-[xy]|gap|opacity|tracking|leading)(?:-|$)/.exec(u);
  if (simple) return simple[1];
  if (/^rounded(?:-|$)/.test(u)) return /^(rounded-(?:tl|tr|br|bl|ss|se|es|ee|[trblse]))(?:-|$)/.exec(u)?.[1] ?? "rounded";
  if (/^shadow(?:-(?:none|2?xs|sm|md|lg|\d*xl|drag|\[[-\d].*\]))?$/.test(u)) return "shadow-size";
  if (/^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(u)) return "weight";
  if (/^text-/.test(u)) {
    const value = u.slice(5);
    if (/^(?:left|center|right|justify|start|end)$/.test(value)) return "align";
    if (/^(?:wrap|nowrap|balance|pretty|ellipsis|clip|shadow(?:-|$)|decoration-)/.test(value)) return;
    if (/^(?:(?:label|body|heading|display)-(?:sm|md|lg|xl)|page-title|section-title|field-label|caption|numeric|table-header|entry|xs|sm|base|lg|\d*xl)(?:\/|$)|^(?:\[(?:length:|[\d.]+(?:px|em|rem|vw|vh|%)|clamp\()|\(length:)/.test(value)) return "font-size";
  }
  if (/^border(?:$|-(?:0|2|4|8|\[[\d.]+(?:px|rem|em)\]))$/.test(u)) return "border-width";
  // Numeric gradient angles describe an image, not a palette step.
  if (/^bg-(?:linear|conic)-/.test(u)) return;
  const color = /^(bg|text|border)-(.+)$/.exec(u);
  if (!color) return;
  const [, prefix, value] = color;
  if (/^(?:transparent|current|inherit|white|black|[a-z]+-\d{2,3}|(?:fg|surface|on|primary|secondary|accent|muted|danger|warning|success|info|line|focus|inverse|brand|neutral)(?:-[\w-]+)?)(?:\/.*)?$/.test(value)
    || /^(?:\[|\()(?:color:|#|rgb|hsl|oklch|oklab|color\(|(?:var\()?--color-)/.test(value)) return prefix + "-color";
}

function lastUtilityWins(classes: string[]): string[] {
  const seen = new Set<string>();
  return classes.filter(Boolean).reduceRight<string[]>((kept, cls) => {
    let depth = 0, start = 0;
    for (let i = 0; i < cls.length; i++) {
      if (cls[i] === "[" || cls[i] === "(") depth++;
      else if (cls[i] === "]" || cls[i] === ")") depth--;
      else if (cls[i] === ":" && depth === 0) start = i + 1;
    }
    const utility = cls.slice(start);
    const scope = cls.slice(0, start) + (utility.startsWith("!") || utility.endsWith("!") ? "!" : "");
    const property = propertyOf(utility.replace(/^!/, "").replace(/!$/, "").replace(/^-/, ""));
    if (property) {
      if (seen.has(scope + property)) return kept;
      for (const name of [property, ...(COVERS[property] ?? [])]) seen.add(scope + name);
    }
    kept.unshift(cls);
    return kept;
  }, []);
}

/** Later inputs replace recognized utilities in the same variant and importance scope. */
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
  return out.length > 1 ? lastUtilityWins(joined.split(/\s+/)).join(" ") : joined;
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
