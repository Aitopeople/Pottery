// Motion controls for the preview iframe. Plain browser JavaScript, served as-is into the user's Vite
// build like inspect.js.
//
// Slow motion: every animation the document runs (CSS transitions, CSS animations and Web Animations
// started from script) plays at a fraction of its speed, so a designer can watch a 150 ms transition
// frame by frame. The Web Animations API exposes all three as Animation objects with a playbackRate.
//
// Reduced motion: `data-motion="reduce"` on the root element. tokens.css gives the movement tokens
// their reduced values under it as well as under `prefers-reduced-motion: reduce`, so the preview can
// show the fallback without changing the OS setting.

/**
 * @param {Window} win the preview window (a jsdom window in tests)
 * @returns {{ handle(msg: unknown): void, rate(): number }}
 */
export function setupMotion(win = window) {
  const doc = win.document;
  let rate = 1;
  // The rate an animation had before slow motion touched it: a page that plays one in reverse (-1) or
  // at double speed keeps that, scaled.
  const own = new WeakMap();
  let frame = 0;

  const adjust = (animation) => {
    if (!own.has(animation)) {
      // Back at 1× nothing needs remembering; an animation first seen now plays as the page set it.
      if (rate === 1) return;
      own.set(animation, animation.playbackRate);
    }
    const target = own.get(animation) * rate;
    if (animation.playbackRate !== target) animation.playbackRate = target;
  };
  const adjustAll = () => {
    for (const animation of doc.getAnimations()) adjust(animation);
  };

  // A transition or animation that starts is adjusted on its first event, before most of it has played.
  // Capture phase on the document sees every element's events, even where a handler stops propagation.
  const onStart = (e) => {
    const target = e.target;
    if (target && typeof target.getAnimations === "function") for (const animation of target.getAnimations({ subtree: true })) adjust(animation);
  };
  const EVENTS = ["transitionrun", "animationstart"];

  // Web Animations started from script (element.animate) send no event: look for them once a frame,
  // only while slowed.
  const poll = () => {
    adjustAll();
    frame = win.requestAnimationFrame(poll);
  };

  const setRate = (next) => {
    const value = Number(next);
    const clean = Number.isFinite(value) && value > 0 ? value : 1;
    if (clean === rate) return;
    const wasSlowed = rate !== 1;
    rate = clean;
    adjustAll();
    if (rate !== 1 && !wasSlowed) {
      for (const type of EVENTS) doc.addEventListener(type, onStart, true);
      frame = win.requestAnimationFrame(poll);
    } else if (rate === 1 && wasSlowed) {
      for (const type of EVENTS) doc.removeEventListener(type, onStart, true);
      win.cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  return {
    handle(msg) {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "pottery:playback-rate") setRate(msg.rate);
      if (msg.type === "pottery:reduced-motion") {
        if (msg.on) doc.documentElement.dataset.motion = "reduce";
        else delete doc.documentElement.dataset.motion;
      }
    },
    rate: () => rate,
  };
}
