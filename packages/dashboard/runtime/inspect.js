// Inspect mode for the preview iframe. Plain browser JavaScript: it is served as-is into the user's
// Vite build. It finds design-system usages through React's dev-mode fibers (the preview plugin tags
// each usage with data-pottery-src), draws hover and selection boxes in a shadow root so the
// project's CSS cannot touch them, and overrides props live through the renderer the DevTools hook
// captured, the same path React DevTools uses.

/** Messages in the dashboard's language, set by the preview runtime; English when run on its own (tests). */
const text = () => (typeof window !== "undefined" && window.__POTTERY_TEXT__) || { clearSelection: "Clear selection", notDevReact: "The preview's React is not in development mode, so edits cannot be shown live." };
const SRC = "data-pottery-src";
const MOD = "data-pottery-module";
const HOST = 5;
const TEXT = 6;

const hook = typeof window === "undefined" ? undefined : window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
const roots = () => [...(window.__POTTERY_ROOTS__ || [])];
const renderer = () => (window.__POTTERY_RENDERERS__ || []).find((r) => typeof r.overrideProps === "function");

function fiberOf(node) {
  for (let n = node; n; n = n.parentNode) {
    const key = Object.keys(n).find((k) => k.startsWith("__reactFiber$"));
    if (key) return n[key];
  }
  return null;
}

const srcOf = (f) => (f.memoizedProps && typeof f.memoizedProps === "object" ? f.memoizedProps[SRC] : undefined);

/**
 * Components pass `{...props}` down, so the tag travels into their internals (Base UI parts, the DOM
 * node). The usage itself is the outermost fiber in an unbroken run carrying the same tag.
 */
export function isTop(f) {
  const src = srcOf(f);
  for (let p = f.return; p; p = p.return) {
    const s = srcOf(p);
    if (s) return s !== src;
  }
  return true;
}

/**
 * Nearest usage site above a fiber: the element a page or story wrote with a design-system tag. Climbs
 * to the outermost fiber with the same tag; fibers in between (providers, memo wrappers) carry no tag
 * and are skipped, so the result always has one.
 */
export function usageOf(fiber) {
  let f = fiber;
  while (f && !srcOf(f)) f = f.return;
  if (!f) return null;
  const src = srcOf(f);
  for (let p = f.return; p; p = p.return) {
    const s = srcOf(p);
    if (!s) continue;
    if (s !== src) break;
    f = p;
  }
  return f;
}

function eachFiber(visit) {
  for (const root of roots()) {
    const stack = [root.current];
    while (stack.length) {
      const f = stack.pop();
      if (!f) continue;
      visit(f);
      if (f.sibling) stack.push(f.sibling);
      if (f.child) stack.push(f.child);
    }
  }
}

function fibersBySrc(src) {
  const out = [];
  eachFiber((f) => {
    if (srcOf(f) === src && isTop(f)) out.push(f);
  });
  return out;
}

/** Outermost DOM rectangles a component fiber renders, portals included. */
function rectOf(fiber) {
  const rects = [];
  const stack = fiber.child ? [fiber.child] : [];
  while (stack.length) {
    const f = stack.pop();
    // Everything popped is a descendant, so its siblings are too.
    if (f.sibling) stack.push(f.sibling);
    if (f.tag === HOST && f.stateNode instanceof Element) {
      const r = f.stateNode.getBoundingClientRect();
      if (r.width || r.height) rects.push(r);
    } else if (f.tag === TEXT && f.stateNode) {
      const range = document.createRange();
      range.selectNodeContents(f.stateNode);
      const r = range.getBoundingClientRect();
      if (r.width || r.height) rects.push(r);
    } else if (f.child) stack.push(f.child);
  }
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { left, top, width: right - left, height: bottom - top };
}

// The tag as written in the source (`Tabs`), not the library's internal name for it (`TabsRoot`).
const displayName = (f) => f.memoizedProps?.["data-pottery-name"] || (f.type && (f.type.displayName || f.type.name)) || "Component";

function serialize(value) {
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
  if (value === undefined) return { kind: "undefined" };
  if (typeof value === "function") return { kind: "function" };
  if (typeof value === "object" && value.$$typeof) return { kind: "node" };
  if (Array.isArray(value)) return { kind: "array", length: value.length };
  return { kind: "object" };
}

function describe(fiber) {
  const props = fiber.memoizedProps;
  const src = props[SRC];
  const out = {};
  for (const [k, v] of Object.entries(props)) if (!k.startsWith("data-pottery-")) out[k] = serialize(v);
  return { src, module: props[MOD], component: displayName(fiber), props: out, instances: fibersBySrc(src).length };
}

// --- Overlay ------------------------------------------------------------------------------------

let host;
let ui;
function overlay() {
  if (ui) return ui;
  host = document.createElement("pottery-inspect");
  host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>
    .box { position: fixed; box-sizing: border-box; border-radius: 4px; pointer-events: none; display: none; }
    .hover { border: 1.5px dashed #2f6fed; background: rgb(47 111 237 / 0.06); }
    .selected { border: 2px solid #2f6fed; background: rgb(47 111 237 / 0.08); }
    .sibling { border: 1.5px dashed #2f6fed; opacity: 0.55; }
    .tag { position: fixed; display: none; align-items: center; gap: 2px; height: 24px; padding: 0 4px 0 8px; border-radius: 6px 6px 6px 0; background: #2f6fed; color: #fff;
      font: 600 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif; white-space: nowrap; pointer-events: auto; box-shadow: 0 2px 8px rgb(0 0 0 / 0.18); }
    .tag.hover { padding-right: 8px; opacity: 0.92; pointer-events: none; }
    .tag button { display: grid; place-items: center; width: 20px; height: 20px; border: 0; border-radius: 4px; background: none; color: inherit; cursor: pointer; padding: 0; }
    .tag button:hover { background: rgb(255 255 255 / 0.2); }
  </style>
  <div class="box hover"></div><div class="tag hover"></div>
  <div class="siblings"></div><div class="box selected"></div>
  <div class="tag sel"><span class="name"></span><button class="close" aria-label="${text().clearSelection}" title="${text().clearSelection}">
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>`;
  document.documentElement.appendChild(host);
  ui = {
    hoverBox: shadow.querySelector(".box.hover"),
    hoverTag: shadow.querySelector(".tag.hover"),
    selBox: shadow.querySelector(".box.selected"),
    selTag: shadow.querySelector(".tag.sel"),
    selName: shadow.querySelector(".tag.sel .name"),
    siblings: shadow.querySelector(".siblings"),
  };
  shadow.querySelector(".close").addEventListener("click", (e) => {
    e.stopPropagation();
    select(null);
  });
  return ui;
}

function place(box, tag, rect, label) {
  if (!rect) {
    box.style.display = "none";
    if (tag) tag.style.display = "none";
    return;
  }
  Object.assign(box.style, { display: "block", left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  if (tag) {
    if (label !== undefined) (tag.querySelector(".name") || tag).textContent = label;
    tag.style.display = "flex";
    const above = rect.top >= 26;
    tag.style.left = `${Math.max(0, rect.left)}px`;
    tag.style.top = `${above ? rect.top - 24 : rect.top + rect.height}px`;
    tag.style.borderRadius = above ? "6px 6px 6px 0" : "0 6px 6px 6px";
  }
}

// --- State --------------------------------------------------------------------------------------

let enabled = false;
let hovered = null;
let selectedSrc = null;
let post = () => {};
/** src → { key: value } edits shown live. */
const overrides = new Map();

function draw() {
  const o = overlay();
  place(o.hoverBox, o.hoverTag, enabled && hovered && hovered.memoizedProps?.[SRC] !== selectedSrc ? rectOf(hovered) : null, hovered ? displayName(hovered) : "");
  const fibers = selectedSrc ? fibersBySrc(selectedSrc) : [];
  const primary = fibers.find((f) => f === selectedFiber || f.alternate === selectedFiber) || fibers[0];
  place(o.selBox, o.selTag, primary ? rectOf(primary) : null, primary ? displayName(primary) : "");
  o.siblings.replaceChildren(
    ...fibers
      .filter((f) => f !== primary)
      .map((f) => {
        const el = document.createElement("div");
        el.className = "box sibling";
        place(el, null, rectOf(f));
        return el;
      }),
  );
}

let selectedFiber = null;
function select(fiber, quiet) {
  selectedFiber = fiber;
  selectedSrc = fiber ? fiber.memoizedProps[SRC] : null;
  draw();
  if (!quiet) post(fiber ? { type: "pottery:selected", selection: describe(fiber) } : { type: "pottery:selected", selection: null });
}

const REMOVE = Symbol("remove");

/**
 * Replace a fiber's props in one call. overrideProps(fiber, path, value) derives the new props from the
 * last rendered ones, so several calls before React re-renders would each undo the previous one; an
 * empty path swaps the whole props object instead.
 */
function rewrite(fiber, changes) {
  const next = { ...fiber.memoizedProps };
  let dirty = false;
  for (const [k, v] of Object.entries(changes)) {
    if (v === REMOVE) {
      if (k in next) {
        delete next[k];
        dirty = true;
      }
    } else if (next[k] !== v || !(k in next)) {
      next[k] = v;
      dirty = true;
    }
  }
  if (dirty) renderer().overrideProps(fiber, [], next);
}

function applyOverrides() {
  if (!renderer()) return;
  for (const [src, props] of overrides) {
    for (const f of fibersBySrc(src)) {
      // A remounted or reloaded instance meets the edit for the first time here: remember its source
      // values first, or cancelling could not restore them.
      rememberOriginals(f, props);
      rewrite(f, props);
    }
  }
}

/**
 * Source values each rendered instance had before its first edit. Instances drawn from one line in a
 * loop differ (one badge per status), so the values are kept per fiber, under both of React's copies.
 */
const instanceOriginals = new WeakMap();

function originalsOf(fiber) {
  let rec = instanceOriginals.get(fiber) || (fiber.alternate && instanceOriginals.get(fiber.alternate));
  if (!rec) rec = {};
  instanceOriginals.set(fiber, rec);
  if (fiber.alternate) instanceOriginals.set(fiber.alternate, rec);
  return rec;
}

function rememberOriginals(f, props) {
  const rec = originalsOf(f);
  for (const k of Object.keys(props)) if (!(k in rec)) rec[k] = k in f.memoizedProps ? f.memoizedProps[k] : REMOVE;
  return rec;
}

function setOverrides(src, props) {
  if (!renderer()) {
    post({ type: "pottery:inspect-error", message: text().notDevReact });
    return;
  }
  const before = overrides.get(src) || {};
  const cleared = Object.keys(before).filter((k) => !(k in props));
  if (Object.keys(props).length) overrides.set(src, props);
  else overrides.delete(src);
  for (const f of fibersBySrc(src)) {
    const rec = rememberOriginals(f, props);
    const changes = { ...props };
    for (const k of cleared) {
      changes[k] = k in rec ? rec[k] : REMOVE;
      delete rec[k];
    }
    rewrite(f, changes);
  }
}

// --- Events -------------------------------------------------------------------------------------

const inOverlay = (e) => host && e.composedPath().includes(host);

function onMove(e) {
  if (inOverlay(e)) return;
  const next = usageOf(fiberOf(e.target));
  if (next !== hovered) {
    hovered = next;
    draw();
  }
}

function block(e) {
  if (inOverlay(e)) return;
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();
}

// Select on pointerdown: browsers send no click to disabled buttons, but pointer events still arrive.
function onPointerDown(e) {
  if (inOverlay(e)) return;
  block(e);
  if (e.button !== 0) return;
  select(usageOf(fiberOf(e.target)));
}

function onKey(e) {
  if (e.key === "Escape" && selectedSrc) {
    e.preventDefault();
    select(null);
  }
}

const BLOCKED = ["click", "pointerup", "mousedown", "mouseup", "dblclick", "contextmenu", "submit", "touchstart"];

function setEnabled(on) {
  if (on === enabled) return;
  enabled = on;
  const method = on ? "addEventListener" : "removeEventListener";
  window[method]("pointermove", onMove, true);
  window[method]("pointerdown", onPointerDown, true);
  for (const type of BLOCKED) window[method](type, block, true);
  document.documentElement.style.cursor = on ? "crosshair" : "";
  if (!on) hovered = null;
  draw();
}

let pendingSelect = null;
function onCommit() {
  applyOverrides();
  if (pendingSelect) {
    const fibers = fibersBySrc(pendingSelect);
    if (fibers.length) {
      selectedFiber = fibers[0];
      selectedSrc = pendingSelect;
      pendingSelect = null;
      post({ type: "pottery:selected", selection: describe(fibers[0]) });
    }
  } else if (selectedSrc) {
    // Hot updates replace fibers; keep the panel's values in step with what renders now, for the
    // instance that was clicked (a loop draws many from one line).
    const fibers = fibersBySrc(selectedSrc);
    if (fibers.length) {
      selectedFiber = fibers.find((f) => f === selectedFiber || f.alternate === selectedFiber) || fibers[0];
      post({ type: "pottery:selection-props", selection: describe(selectedFiber) });
    } else select(null);
  }
  draw();
}

export function setupInspect(postMessage) {
  post = postMessage;
  // Debug handle and a direct-open switch: /__pottery/preview?story=…&inspect=1
  window.__POTTERY_INSPECT__ = { fibersBySrc, usageOf, fiberOf, rectOf, describe, setOverrides, eachFiber, srcOf, isTop, overlay: () => ui };
  if (new URLSearchParams(location.search).get("inspect") === "1") queueMicrotask(() => setEnabled(true));
  window.__POTTERY_ON_COMMIT__ = () => queueMicrotask(onCommit);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", draw, true);
  window.addEventListener("resize", draw);
  const api = {
    handle(msg) {
      if (msg.type === "pottery:inspect") {
        setEnabled(!!msg.on);
        // Any newer request replaces a selection still waiting for its usage to render.
        if (msg.select !== undefined && msg.select !== pendingSelect) pendingSelect = null;
        if (msg.select !== undefined && msg.select !== selectedSrc) {
          if (msg.select === null) select(null, true);
          else {
            const fibers = fibersBySrc(msg.select);
            if (fibers.length) select(fibers[0]);
            else pendingSelect = msg.select;
          }
        }
      }
      if (msg.type === "pottery:override") setOverrides(msg.src, msg.props || {});
      if (msg.type === "pottery:override-clear") {
        overrides.delete(msg.src);
        for (const f of fibersBySrc(msg.src)) for (const k of Object.keys(originalsOf(f))) delete originalsOf(f)[k];
      }
    },
    /** A new story renders: drop the selection and edits that belonged to the old tree. */
    reset() {
      overrides.clear();
      hovered = null;
      pendingSelect = null;
      if (selectedSrc) select(null);
    },
    available: () => !!renderer() || !hook,
  };
  window.__POTTERY_INSPECT__.handle = api.handle;
  window.__POTTERY_INSPECT__.state = () => ({ enabled, selectedSrc, pendingSelect, overrides: Object.fromEntries(overrides) });
  return api;
}
