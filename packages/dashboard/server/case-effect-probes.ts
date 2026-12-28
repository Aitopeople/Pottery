import { readProbe } from "./immersive.js";
import type { Condition, PwPage, VerifyRun } from "./verify.js";

type EffectInput = Pick<VerifyRun, "findings" | "target" | "canvases"> & {
  page: PwPage;
  caseId: string;
  condition: Condition;
};

/** Read the live layer after settling. Compare the drawing buffer with its own
 * surface so authored crops, rounding and masks on the composition stay free. */
export async function probeEffect({ page, caseId, findings }: EffectInput) {
  const [name, mode] = caseId.split(".");
  const reduced = mode === "reduced";
  const failure = findings.find(f => f.severity === "error" &&
    (f.kind === "effect-compile" || (reduced && f.kind === "effect-idle")));
  if (failure) return { ok: false, actual: failure.message };
  const probe = await readProbe(page);
  if (!probe?.canvases.length) throw Error("No effects runtime measurements");
  const matching = probe.canvases.filter(c => c.layers.some(l => l.effect === name && l.visible));
  const readings = matching.length ? matching : probe.canvases.filter(c => c.state === "unavailable");
  if (!readings.length) throw Error("No visible layer registered for " + name);
  const measurements = [];
  for (const c of readings) {
    if (c.error || c.reason === "compile") return { ok: false, actual: c.error?.message ?? "Compilation failed" };
    const fallback = c.state === "unavailable";
    if (!reduced && fallback) throw Error(c.reason ?? "No usable GPU");
    if (!fallback && (!c.rendered || !c.rect)) throw Error("Missing rendered frame or surface measurements");
    const dom = await page.evaluate(id => {
      const host = document.querySelector('[data-effect-id="' + CSS.escape(id) + '"]');
      const surface = host?.querySelector('[data-slot="effect-surface"]');
      if (!surface || !host) return null;
      const rect = surface.getBoundingClientRect();
      const canvas = surface.querySelector("canvas");
      const visible = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      };
      const bounds = canvas?.getBoundingClientRect();
      const fits = !!canvas && !!bounds && visible(canvas) && canvas.width > 0 && canvas.height > 0 &&
        (["left", "top", "right", "bottom"] as const).every(k => Math.abs(rect[k] - bounds[k]) <= 1);
      const headings = Array.from(document.querySelectorAll("#root h1, #root h2, #root [role=heading]"));
      const content = headings.every(h => visible(h) && !!h.textContent?.trim());
      const poster = Array.from(host.querySelectorAll('[data-slot="effect-poster"]')).some(el =>
        visible(el) && (!(el instanceof HTMLImageElement) || el.complete && el.naturalWidth > 0));
      return { width: Math.round(rect.width), height: Math.round(rect.height), fits, poster, content, headings: headings.length };
    }, c.id);
    if (!dom) throw Error("Cannot locate the measured effect surface");
    const rendered = !fallback && dom.fits && !!c.rendered?.count && c.pixels > 0;
    const stationary = fallback || (c.idle && c.rendered?.reduced === true);
    const retained = dom.content && (rendered || (fallback && (dom.poster || dom.headings > 0)));
    const ok = reduced ? stationary && retained : rendered;
    measurements.push({ name, state: c.state, ...dom, frames: c.rendered?.count, stationary, ok });
  }
  return { ok: measurements.every(m => m.ok), actual: JSON.stringify(measurements) };
}
