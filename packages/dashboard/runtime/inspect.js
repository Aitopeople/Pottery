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

// React names the property `__reactFiber$<random>` once per copy of React: remember it instead of
// listing every node's keys.
let fiberKey = null;
function fiberOf(node) {
  for (let n = node; n; n = n.parentNode) {
    const known = fiberKey && n[fiberKey];
    if (known) return known;
    const key = Object.keys(n).find((k) => k.startsWith("__reactFiber$"));
    if (key) {
      fiberKey = key;
      return n[key];
    }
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

// Measure empty bands between direct flow children. A shared grid can have
// zero CSS gap and still reserve space via margins or unused tracks.
function childSpacing(box) {
  const rects = [];
  for (const child of box.children) {
    const css = getComputedStyle(child);
    if (css.position === "absolute" || css.position === "fixed" || css.visibility !== "visible") continue;
    const rect = child.getBoundingClientRect();
    if (rect.width && rect.height) rects.push(rect);
  }
  // A single flex line has one ordering axis, even with staggered alignment.
  // In grids and wrapped layouts only compare neighbors sharing a row or column.
  const css = getComputedStyle(box);
  const single = css.display.endsWith("flex") && css.flexWrap === "nowrap";
  const vertical = css.flexDirection.startsWith("column") !== css.writingMode.startsWith("vertical");
  const bands = (start, end, cross, far) => {
    if (single && vertical !== (start === "top")) return;
    rects.sort((a, b) => a[start] - b[start]);
    let min = Infinity, max = -Infinity;
    for (let i = 1; i < rects.length; i++) {
      const r = rects[i];
      for (let j = i - 1; j >= 0; j--) {
        const prev = rects[j];
        if (!single) {
          if (prev[far] <= r[cross] || prev[cross] >= r[far]) continue;
          // Overlap across two axes does not identify a direction in a grid.
          if (prev[end] > r[start]) break;
        }
        const space = Math.round((r[start] - prev[end]) * 10) / 10;
        min = Math.min(min, space);
        max = Math.max(max, space);
        break;
      }
    }
    if (Number.isFinite(min)) return min === max ? min + "px" : min + (min < 0 ? " … " : "–") + max + "px";
  };
  const verticalSpace = bands("top", "bottom", "left", "right");
  const horizontalSpace = bands("left", "right", "top", "bottom");
  return { ...(verticalSpace && { verticalSpace }), ...(horizontalSpace && { horizontalSpace }) };
}

// Only report a single host. Fragments and portals have no shared CSS box.
function singleHost(fiber) {
  let f = fiber.child;
  while (f && !f.sibling && f.tag !== HOST && f.tag !== 4) f = f.child;
  if (!f || f.sibling || f.tag !== HOST || !(f.stateNode instanceof Element)) return;
  return f.stateNode;
}

// Observe annotated defaults and overrides only. Unmarked artwork or other icon
// libraries carry no policy judgement. Group duplicates such as table headers.
export function measuredIcons(fiber) {
  const root = singleHost(fiber);
  if (!root) return;
  const selector = "[data-pottery-icon][data-pottery-source]";
  const nodes = root.matches(selector) ? [root] : root.querySelectorAll(selector);
  if (!nodes.length) return;
  const groups = new Map();
  for (const node of nodes) {
    const name = node.dataset.potteryIcon;
    const source = node.dataset.potterySource === "lucide" && node.classList.contains("lucide") ? "lucide" : "custom";
    const { width, height } = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    if (!width || !height || style.visibility !== "visible" || style.opacity === "0") continue;
    // Rotating icons keep their CSS size even when their bounding rectangle grows.
    const size = Math.round(parseFloat(style.width) || width) + " × " + Math.round(parseFloat(style.height) || height);
    const key = JSON.stringify([name, source, size]);
    const item = groups.get(key);
    if (item) item.count++;
    else groups.set(key, { name, source, size, count: 1 });
  }
  if (groups.size) return Array.from(groups.values());
}

// Report declared metadata only for the selected chart. No inference from colors,
// private Recharts state or the absence of an annotated alternative.
export function chartInfo(fiber) {
  const root = singleHost(fiber);
  const frame = root?.closest("[data-slot=chart-frame]");
  const host = frame ?? root?.closest("[data-slot=chart-group],[data-slot=chart]");
  if (!host) return;
  const { chartSeries, chartAxis, chartMissing, chartPosition } = host.dataset;
  let series = [];
  if (chartSeries) {
    try {
      const parsed = JSON.parse(chartSeries);
      if (Array.isArray(parsed)) series = parsed.filter(s => typeof s?.label === "string" && typeof s.color === "string")
        .map(({ label, color, unit }) => ({ label, color, unit: typeof unit === "string" ? unit : undefined }));
    } catch { /* A locally edited attribute can be incomplete. */ }
  }
  const values = host.matches("[data-slot=chart-group]") ||
    [...host.querySelectorAll("[data-slot=chart-group],table,[data-slot=chart-values-list],[data-chart-values]")]
      .some(el => !el.closest("[role=status],[role=tooltip],.recharts-tooltip-wrapper,[hidden],[aria-hidden=true]"));
  const legend = host.querySelector("[data-slot=chart-key]")?.getBoundingClientRect();
  const plot = host.querySelector("[data-slot=chart]")?.getBoundingClientRect();
  let actual;
  if (legend?.width && legend.height && plot?.width && plot.height) {
    if (legend.bottom <= plot.top) actual = "top";
    else if (legend.top >= plot.bottom) actual = "bottom";
    else if (legend.right <= plot.left) actual = "left";
    else if (legend.left >= plot.right) actual = "right";
  }
  return { series, axis: chartAxis, missing: chartMissing, position: chartPosition, actual, values };
}

export function measuredLayout(fiber) {
  const el = singleHost(fiber);
  if (!el) return;
  // A local Grid, StatGroup or CardGroup wraps the grid in a query container.
  const grid = el.firstElementChild;
  const wrapped = grid && (
    (el.classList.contains("@container/ptry-grid") && grid.matches("[data-slot=grid][data-responsive=container]")) ||
    (el.dataset.slot === "card-group" && grid.hasAttribute("data-card-align")) ||
    (el.dataset.slot === "stat-group" && grid.dataset.slot === "stat-grid") ||
    (el.dataset.slot === "description-list" && grid.matches("dl"))
  );
  const box = wrapped ? grid : el;
  const css = getComputedStyle(box);
  const { width, minWidth, maxWidth, height, display, gap, rowGap, columnGap, padding, margin, alignItems, justifyContent, textAlign } = css;
  const gridInfo = {};
  if (display.endsWith("grid")) {
    const tracks = css.gridTemplateColumns.match(/[\d.]+px/g) || [];
    const point = css.getPropertyValue("--ptry-grid-at").trim();
    const planned = box.hasAttribute("data-grid-cascade") ? Number(css.getPropertyValue("--ptry-tracks"))
      : point && Number(box.dataset.gridTracks?.split(" ")[Number(point)]);
    if (planned > 0) gridInfo.plannedColumns = String(planned);
    if (tracks.length) gridInfo.columns = String(tracks.length);
    if (box.dataset.repeat === "auto-fit") gridInfo.visibleColumns = String(tracks.filter(t => parseFloat(t) > 0).length);
    if (box.dataset.repeat) gridInfo.repeat = box.dataset.repeat;
    if (box.dataset.slot === "grid") gridInfo.basis = box.dataset.responsive || "viewport";
    else if (box.dataset.responsive) gridInfo.basis = box.dataset.responsive;
    gridInfo.justifyItems = css.justifyItems;
  }
  if (["grid", "container", "simple-grid", "page-shell-content"].includes(box.dataset.slot)) {
    gridInfo.insetStart = css.paddingInlineStart;
    gridInfo.insetEnd = css.paddingInlineEnd;
  }
  return { width, minWidth, maxWidth, height, display, gap, rowGap, columnGap, padding, margin, alignItems, justifyContent, textAlign, ...gridInfo, ...(/(grid|flex)$/.test(display) && childSpacing(box)) };
}

/** `instances`: the count when the caller already listed the usage's fibers, saving a second walk. */
function describe(fiber, instances) {
  const props = fiber.memoizedProps;
  const src = props[SRC];
  const out = {};
  for (const [k, v] of Object.entries(props)) if (!k.startsWith("data-pottery-")) out[k] = serialize(v);
  return { src, icons: measuredIcons(fiber), chart: chartInfo(fiber), layout: measuredLayout(fiber), module: props[MOD], component: displayName(fiber), props: out, instances: instances ?? fibersBySrc(src).length };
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
    :host { --clay: 163 69 41; }
    .hover { border: 1.5px dashed rgb(var(--clay)); background: rgb(var(--clay) / 0.06); }
    .selected { border: 2px solid rgb(var(--clay)); background: rgb(var(--clay) / 0.08); }
    .sibling { border: 1.5px dashed rgb(var(--clay)); opacity: 0.55; }
    .tag { position: fixed; display: none; align-items: center; gap: 2px; height: 24px; padding: 0 4px 0 8px; border-radius: 6px 6px 6px 0; background: rgb(var(--clay)); color: #fff;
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
  drawHover();
  drawSelection();
}

function drawHover() {
  const o = overlay();
  place(o.hoverBox, o.hoverTag, enabled && hovered && hovered.memoizedProps?.[SRC] !== selectedSrc ? rectOf(hovered) : null, hovered ? displayName(hovered) : "");
}

function drawSelection() {
  const o = overlay();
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

// --- Frame scheduling ---------------------------------------------------------------------------
// Pointer moves, scrolls and React commits arrive many times a frame. Each only notes what changed;
// the work (finding the usage under the pointer, measuring boxes, walking the fiber tree, telling
// the dashboard) runs once in the next frame, on the newest state.

let frameRequested = false;
const due = { hover: false, selection: false, report: false };
/** Where the pointer last was, and the element `hovered` was last worked out from. */
let pointerTarget = null;
let resolvedTarget = null;

function later(...what) {
  for (const w of what) due[w] = true;
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(runFrame);
}

function runFrame() {
  frameRequested = false;
  const { selection, report } = due;
  let hover = due.hover;
  due.hover = due.selection = due.report = false;
  if (pointerTarget !== resolvedTarget) {
    resolvedTarget = pointerTarget;
    const next = enabled && pointerTarget ? usageOf(fiberOf(pointerTarget)) : null;
    if (next !== hovered) {
      hovered = next;
      hover = true;
    }
  }
  if (report) reportSelection();
  if (selection) drawSelection();
  if (hover) drawHover();
}

/** The last selection the dashboard was told about, so an unchanged one is not sent again. */
let lastReport = "";
const reported = (selection) => {
  lastReport = selection ? JSON.stringify(selection) : "";
  return selection;
};

/** After commits: keep the panel's values in step with what renders now. */
function reportSelection() {
  if (!selectedSrc) return;
  // Hot updates replace fibers; follow the instance that was clicked (a loop draws many from one line).
  const fibers = fibersBySrc(selectedSrc);
  if (!fibers.length) {
    select(null);
    return;
  }
  selectedFiber = fibers.find((f) => f === selectedFiber || f.alternate === selectedFiber) || fibers[0];
  const selection = describe(selectedFiber, fibers.length);
  if (JSON.stringify(selection) === lastReport) return;
  post({ type: "pottery:selection-props", selection: reported(selection) });
}

let selectedFiber = null;
function select(fiber, quiet) {
  selectedFiber = fiber;
  selectedSrc = fiber ? fiber.memoizedProps[SRC] : null;
  draw();
  const selection = reported(fiber ? describe(fiber) : null);
  if (!quiet) post({ type: "pottery:selected", selection });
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
    if (k.startsWith("classNames.")) {
      const slot = k.slice("classNames.".length);
      const current = next.classNames ?? {};
      if (v === REMOVE || v === undefined) {
        if (!Object.hasOwn(current, slot)) continue;
        next.classNames = { ...current };
        delete next.classNames[slot];
        if (!Object.keys(next.classNames).length) delete next.classNames;
      } else {
        if (current[slot] === v) continue;
        next.classNames = { ...current, [slot]: v };
      }
      dirty = true;
      continue;
    }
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
  for (const k of Object.keys(props)) {
    if (k in rec) continue;
    const slot = k.startsWith("classNames.");
    const source = slot ? f.memoizedProps.classNames ?? {} : f.memoizedProps;
    const key = slot ? k.slice("classNames.".length) : k;
    rec[k] = Object.hasOwn(source, key) ? source[key] : REMOVE;
  }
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

// Only note where the pointer is; the next frame works out the usage, and only if the element changed.
function onMove(e) {
  if (inOverlay(e)) return;
  pointerTarget = e.target;
  later();
}

const onViewport = () => later("hover", "selection");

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
  pointerTarget = resolvedTarget = null;
  draw();
}

let pendingSelect = null;
/**
 * After React commits. Overrides are applied in the same task, before the browser paints, so a newly
 * mounted instance never shows its source values for a frame. Reporting and drawing wait for the frame.
 */
function onCommit() {
  applyOverrides();
  if (pendingSelect) {
    const fibers = fibersBySrc(pendingSelect);
    if (fibers.length) {
      selectedFiber = fibers[0];
      selectedSrc = pendingSelect;
      pendingSelect = null;
      post({ type: "pottery:selected", selection: reported(describe(fibers[0], fibers.length)) });
    }
  } else if (selectedSrc) later("report");
  // The fibers under the pointer may have been replaced: work the hovered usage out again.
  resolvedTarget = null;
  later("hover", "selection");
}

export function setupInspect(postMessage) {
  post = postMessage;
  // Debug handle and a direct-open switch: /__pottery/preview?story=…&inspect=1
  window.__POTTERY_INSPECT__ = { fibersBySrc, usageOf, fiberOf, rectOf, describe, setOverrides, eachFiber, srcOf, isTop, overlay: () => ui };
  if (new URLSearchParams(location.search).get("inspect") === "1") queueMicrotask(() => setEnabled(true));
  // A burst of commits in one task (a hot update, a live edit) is handled once.
  let commitQueued = false;
  window.__POTTERY_ON_COMMIT__ = () => {
    if (commitQueued) return;
    commitQueued = true;
    queueMicrotask(() => {
      commitQueued = false;
      onCommit();
    });
  };
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onViewport, true);
  window.addEventListener("resize", () => later("hover", "selection", "report"));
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
      resolvedTarget = null;
      pendingSelect = null;
      if (selectedSrc) select(null);
    },
    available: () => !!renderer() || !hook,
  };
  window.__POTTERY_INSPECT__.handle = api.handle;
  window.__POTTERY_INSPECT__.state = () => ({ enabled, selectedSrc, pendingSelect, overrides: Object.fromEntries(overrides) });
  return api;
}
