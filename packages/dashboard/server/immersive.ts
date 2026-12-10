/**
 * What `pottery verify` adds for stories tagged `immersive` (effects, scroll scenes): the conditions only
 * they run under, the checks that read the effects runtime's probe (`window.__POTTERY_EFFECTS__`, see
 * design-system/effects/README.md), and the filmstrip of stills an agent looks at.
 */

/** The tag that turns the checks in this file on. */
export const IMMERSIVE = "immersive";

/**
 * `gpu:none`: canvases cannot get a WebGL, WebGL2 or WebGPU context and `navigator.gpu` is gone, as on a
 * machine whose GPU is blocklisted. 2D canvases still work (the runtime parses colors through one).
 */
export const NO_GPU = `(() => {
  const blocked = /^(webgl|webgl2|experimental-webgl|webgpu)$/;
  for (const C of [globalThis.HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!C) continue;
    const getContext = C.prototype.getContext;
    C.prototype.getContext = function (type, ...rest) { return blocked.test(String(type)) ? null : getContext.call(this, type, ...rest); };
  }
  try { delete Navigator.prototype.gpu; } catch {}
  if ("gpu" in navigator) try { Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true }); } catch {}
})();`;

/** `motion:attr`: reduced motion asked for by the page's own setting, not by the media query. */
export const MOTION_ATTR = `(() => {
  const set = () => document.documentElement && document.documentElement.setAttribute("data-motion", "reduce");
  set();
  if (!document.documentElement) new MutationObserver((_, o) => { if (document.documentElement) { set(); o.disconnect(); } }).observe(document, { childList: true });
})();`;
