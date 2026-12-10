import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom lacks the layout APIs Base UI, cmdk, embla and recharts reach for. Inert stand-ins are enough:
// the tests check roles, names, focus and keyboard behaviour, not geometry.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
const g = globalThis as Record<string, unknown>;
g.ResizeObserver ??= NoopObserver;
g.IntersectionObserver ??= NoopObserver;
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
})) as typeof window.matchMedia;
Element.prototype.scrollIntoView ??= function () {};
Element.prototype.scrollTo ??= function () {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= function () {};
Element.prototype.setPointerCapture ??= function () {};
Element.prototype.getAnimations ??= () => [];
// jsdom has no canvas: getContext logs "Not implemented" and returns nothing. Say "no context" quietly;
// an effect story then shows its poster, as in a browser without WebGL2.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
document.documentElement.lang = "en";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.colorScheme;
});
