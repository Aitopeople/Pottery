export type ClassValue = string | number | null | undefined | false | ClassValue[] | Record<string, unknown>;

/** Join class values. Later classes are appended; the design system avoids conflicting utilities instead of merging them. */
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const walk = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string" || typeof value === "number") out.push(String(value));
    else if (Array.isArray(value)) value.forEach(walk);
    else for (const [key, on] of Object.entries(value)) if (on) out.push(key);
  };
  inputs.forEach(walk);
  return out.join(" ");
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
 * Base UI redirects Tab with temporary stops on each side of a popup and its portal owner.
 * Keep keyboard redirection and the separate VoiceOver stops. A tabbable stop cannot also
 * be aria-hidden. Only touch the guards belonging to this popup, even inside a dialog.
 */
export function exposePopupTabStops(positioner: HTMLElement | null, control?: HTMLElement | null) {
  if (!positioner) return;
  const doc = positioner.ownerDocument;
  const popup = positioner.querySelector(':scope > :is([role="menu"],[data-slot="select-popup"])');
  if (!popup) return;
  const trigger = control ?? doc.getElementById(popup.getAttribute("aria-labelledby") ?? "");
  const update = () => {
    const portalId = positioner.closest("[data-base-ui-portal]")?.id || positioner.parentElement?.id;
    const owner = portalId && Array.from(doc.querySelectorAll("span[aria-owns]")).find(el => el.getAttribute("aria-owns") === portalId);
    for (const anchor of [popup, trigger, owner]) {
      if (!anchor) continue;
      for (const stop of [anchor.previousElementSibling, anchor.nextElementSibling]) {
        if (!stop?.matches('[data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"]')) continue;
        // Inside a composite menubar only its active trigger may be tabbable. MenubarContent
        // hands Tab to that trigger. Ordinary portals still need their outside stops.
        if (stop.parentElement?.getAttribute("role") === "menubar") stop.setAttribute("tabindex", "-1");
        else stop.removeAttribute("aria-hidden");
      }
    }
  };
  const observer = new MutationObserver(update);
  observer.observe(positioner, { childList: true });
  if (trigger?.parentElement) observer.observe(trigger.parentElement, { childList: true });
  update();
  return () => observer.disconnect();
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
