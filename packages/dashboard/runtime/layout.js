// Shared by verify and the preview. Read geometry only: no scrolling, focus changes, or sample text in reports.
export function measureLayout(doc = document, onIssue, onGuide) {
  const win = doc.defaultView;
  const issues = [];
  const rect = el => el.getBoundingClientRect();
  const shown = el => el && !el.closest("[inert],[hidden],[aria-hidden=true]") &&
    el.getClientRects().length && rect(el).height > 1 && rect(el).width > 1 && win.getComputedStyle(el).visibility !== "hidden";
  const label = el => {
    const slot = el.dataset?.slot || el.getAttribute("role") || el.localName;
    const source = el.closest("[data-pottery-src]")?.getAttribute("data-pottery-src");
    return source ? slot + " (" + source + ")" : slot;
  };
  const report = (rule, message, nodes, severity = "error", kind = "layout") => {
    const issue = { kind, rule, message, severity, nodes: nodes.map(label) };
    issues.push(issue);
    onIssue?.(issue, nodes);
  };

  // The dashboard and CLI must agree even while a popup is open. Include both logical edges
  // and never send field values, visible copy or generated DOM ids in the diagnostics.
  const html = doc.documentElement;
  if (html.scrollWidth > html.clientWidth + 1) {
    const width = html.clientWidth;
    const wide = new Set();
    const first = [];
    for (const el of doc.body.querySelectorAll("*")) {
      const box = rect(el);
      if (box.right <= width + 1 && box.left >= -1) continue;
      if (!shown(el)) continue;
      wide.add(el);
      if (!wide.has(el.parentElement)) first.push(el);
      if (first.length === 5) break;
    }
    // A single unbroken text run can escape its paragraph while every
    // element box still fits. Point to the owning element, never its copy.
    if (!first.length) {
      const run = doc.createRange();
      for (const el of doc.body.querySelectorAll("*")) {
        if (el.clientWidth <= 1 || el.scrollWidth <= el.clientWidth + 1 || !shown(el)) continue;
        if (win.getComputedStyle(el).overflowX !== "visible") continue;
        for (const text of el.childNodes) {
          if (text.nodeType !== 3 || !text.textContent.trim()) continue;
          run.selectNodeContents(text);
          const box = run.getBoundingClientRect();
          if (box.left >= -1 && box.right <= width + 1) continue;
          first.push(el);
          break;
        }
        if (first.length === 5) break;
      }
    }
    report("document-width", html.scrollWidth + "px > " + width + "px", first, "error", "overflow");
  }

  const clipped = [], collapsed = [], expanded = [];
  for (const el of doc.querySelectorAll("#root *, [data-base-ui-portal] *")) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (el.clientWidth <= 1 || el.clientHeight <= 1) continue;
    const horizontal = el.scrollWidth > el.clientWidth + 1;
    const vertical = el.scrollHeight > el.clientHeight + 1;
    if (!horizontal && !vertical) continue;
    if (el.parentElement?.matches('button[data-slot="table-disclosure"][aria-expanded="true"]') && shown(el)) {
      if (expanded.length < 5) expanded.push(el);
      continue;
    }
    const style = win.getComputedStyle(el);
    if (style.clipPath !== "none" || (style.clip && style.clip !== "auto")) continue;
    const cutX = horizontal && (style.overflowX !== "visible" || style.textOverflow === "ellipsis");
    const cutY = vertical && ["hidden", "clip"].includes(style.overflowY);
    if ((!cutX && !cutY) || !shown(el)) continue;
    // A disclosure is only evidence of intent. Opening it still requires an input check.
    const button = el.closest('button[data-slot="table-disclosure"][aria-expanded="false"]:enabled:not([aria-disabled="true"])');
    const list = cutX && !cutY && button ? collapsed : clipped;
    if (list.length < 5) list.push(el);
    if (clipped.length === 5 && collapsed.length === 5 && expanded.length === 5) break;
  }
  if (expanded.length) report("expanded-cell-overflow", "expanded table text exceeds its box", expanded);
  if (clipped.length) report("text-clipped", "text cut off inside its box", clipped, "warn", "clipped");

  if (collapsed.length) report("text-disclosure", "truncated table text, check access to the full value by touch and keyboard", collapsed, "warn", "clipped");

  // The rendered value of a native date control can be cut off inside a
  // browser shadow tree even when scrollWidth equals clientWidth. The buffer
  // is a review hint for a localized ten-character date and picker affordance.
  const dates = [], fragmented = [];
  for (const input of doc.querySelectorAll('input[type="date"][data-slot="input"]')) {
    if (!shown(input)) continue;
    const s = win.getComputedStyle(input);
    const content = input.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    if (content < 6.75 * parseFloat(s.fontSize) - 1 || input.scrollWidth > input.clientWidth + 1) dates.push(input);
    if (dates.length === 5) break;
  }
  // A short button label wrapping at every letter is not an overflow. Check
  // real lines, leaving vertical writing, icons and authored breaks alone.
  for (const button of doc.querySelectorAll('button[data-slot="button"]')) {
    const text = button.firstChild;
    if (button.childNodes.length !== 1 || text?.nodeType !== 3) continue;
    const copy = text.textContent.trim();
    if (!/^\p{Letter}{2,16}$/u.test(copy) || !shown(button)) continue;
    const s = win.getComputedStyle(button);
    if (s.writingMode !== "horizontal-tb" || button.clientHeight < parseFloat(s.lineHeight) * 2 - 1) continue;
    const run = doc.createRange();
    run.selectNodeContents(text);
    const rows = new Set([...run.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top)));
    if (rows.size === [...copy].length) fragmented.push(button);
    if (fragmented.length === 5) break;
  }
  if (dates.length) report("date-space", "check that the full native date and picker fit", dates, "warn");
  if (fragmented.length) report("action-wrap", "short button label wraps at every letter", fragmented, "warn");

  // Anchored menus and lists should reflow within the space their positioner can use.
  // A tall list that scrolls inside the viewport is fine. Inline lists have no such contract.
  for (const popup of doc.querySelectorAll('[data-base-ui-portal] :is([role=menu],[role=listbox],[role=tooltip])')) {
    if (!shown(popup) || popup.closest("[data-anchor-hidden]")) continue;
    const positioner = popup.closest("[data-side]");
    if (!positioner || !win.getComputedStyle(positioner).getPropertyValue("--available-width")) continue;
    const { left, top, right, bottom } = rect(popup);
    const dx = Math.max(0, -left, right - html.clientWidth);
    const dy = Math.max(0, -top, bottom - win.innerHeight);
    if (dx > 1 || dy > 1) {
      report("popup-bounds", "outside viewport X " + Math.ceil(dx) + "px, Y " + Math.ceil(dy) + "px", [popup]);
    }
  }

  // Opt into alignment only for peers the component puts on shared tracks.
  for (const group of doc.querySelectorAll('[data-card-align="compare"],[data-card-align="footer"],[data-slot="stat-grid"]')) {
    const stat = group.dataset.slot === "stat-grid";
    const rows = [];
    for (const card of group.querySelectorAll(stat ? ':scope > [data-slot="stat"]' : ':scope > [data-slot="card"]')) {
      if (!shown(card)) continue;
      const top = rect(card).top;
      let row = rows.find(r => Math.abs(r.top - top) <= 1);
      if (!row) rows.push(row = { top, cards: [] });
      row.cards.push(card);
    }
    for (const { cards } of rows) {
      if (cards.length < 2) continue;
      const slots = stat ? ["label", "value", "change", "hint"]
        : group.dataset.cardAlign === "footer" ? ["footer"] : ["title", "description", "content", "footer"];
      for (const slot of slots) {
        const selector = stat ? ':scope > [data-slot="stat-' + slot + '"]'
          : slot === "title" || slot === "description"
            ? ':scope > [data-slot="card-header"] ' + (slot === "title" ? '[data-slot="card-title"],:scope > [data-slot="card-header"] > :is(h2,h3,h4,h5,h6)' : '> p')
            : ':scope > [data-slot="card-' + slot + '"]';
        const parts = cards.map(el => el.querySelector(selector)).filter(shown);
        if (parts.length < 2) continue;
        const points = parts.map(el => slot === "footer" ? rect(el).bottom : rect(el).top);
        const delta = Math.max(...points) - Math.min(...points);
        if (delta > 1) report(stat ? "stat-alignment" : "card-alignment", slot + " Δ" + delta.toFixed(1) + "px", [parts[points.indexOf(Math.min(...points))], parts[points.indexOf(Math.max(...points))]]);
      }
    }
  }

  // A viewport can grow beyond a clipped root even when scrollHeight === clientHeight.
  for (const area of doc.querySelectorAll('[data-slot="scroll-area"]')) {
    const view = area.querySelector('[data-slot="scroll-area-viewport"]') || area.firstElementChild;
    if (shown(view) && view.clientHeight > area.clientHeight + 1 && /hidden|clip/.test(win.getComputedStyle(area).overflowY)) {
      report("scroll-unreachable", "viewport " + view.clientHeight + "px > root " + area.clientHeight + "px", [area, view]);
    }
  }

  // Test possible movement, not just the current rectangle. A control below the fold inside a real
  // scrollport is reachable. A fixed sheet with no such scrollport is not.
  const controls = 'h1,h2,h3,h4,h5,h6,[role="heading"],a[href],button,input,select,textarea,[role=button],[tabindex="0"]';
  for (const popup of doc.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')) {
    if (!shown(popup)) continue;
    for (const el of popup.querySelectorAll(controls)) {
      if (!shown(el)) continue;
      let { left, top, right, bottom, width, height } = rect(el);
      const isControl = el.matches("a[href],button,input,select,textarea,[role=button],[tabindex='0']");
      const minX = isControl ? Math.min(24, width) : 1;
      const minY = isControl ? Math.min(24, height) : 1;
      let clip;
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        const style = win.getComputedStyle(parent);
        const box = rect(parent);
        const startX = box.left + parent.clientLeft, startY = box.top + parent.clientTop;
        // Reachable interval over all legal scroll positions. RTL scrollLeft runs from a
        // negative minimum to zero. A child aligned past the start cannot scroll back into view.
        if (/auto|scroll/.test(style.overflowX)) {
          const range = Math.max(0, parent.scrollWidth - parent.clientWidth);
          const ltr = style.direction !== "rtl";
          left += parent.scrollLeft - (ltr ? range : 0);
          right += parent.scrollLeft + (ltr ? 0 : range);
        }
        if (/auto|scroll/.test(style.overflowY)) {
          top += parent.scrollTop - Math.max(0, parent.scrollHeight - parent.clientHeight);
          bottom += parent.scrollTop;
        }
        if (/auto|scroll|clip|hidden/.test(style.overflowX)) {
          left = Math.max(left, startX);
          right = Math.min(right, startX + parent.clientWidth);
        }
        if (/auto|scroll|clip|hidden/.test(style.overflowY)) {
          top = Math.max(top, startY);
          bottom = Math.min(bottom, startY + parent.clientHeight);
        }
        if (style.position === "fixed") {
          left = Math.max(left, 0);
          top = Math.max(top, 0);
          right = Math.min(right, win.innerWidth);
          bottom = Math.min(bottom, win.innerHeight);
        }
        if (right - left < minX - 0.5 || bottom - top < minY - 0.5) {
          clip = parent;
          break;
        }
        if (style.position === "fixed") break;
      }
      if (clip) {
        const visible = Math.max(0, Math.round(right - left)) + "×" + Math.max(0, Math.round(bottom - top));
        report("overlay-unreachable", "reachable " + visible + "px, viewport " + win.innerWidth + "×" + win.innerHeight + "px", [popup, el, clip]);
        break;
      }
    }
  }

  // Exclude the document: an independently scrolling table inside a long page is common.
  const scrolls = new Set();
  for (const el of doc.body.querySelectorAll("*")) {
    if (!el.clientHeight || el.scrollHeight <= el.clientHeight + 1) continue;
    if (!/auto|scroll/.test(win.getComputedStyle(el).overflowY) || !shown(el)) continue;
    scrolls.add(el);
    for (let node = el.parentElement; node; node = node.parentElement) {
      if (scrolls.has(node)) {
        report("nested-scroll", "Y " + el.clientHeight + "/" + el.scrollHeight + "px inside " + node.clientHeight + "/" + node.scrollHeight + "px", [node, el], "warn");
        break;
      }
    }
  }
  if (onGuide) {
    // Optional, visible markers only. One guide shows the content edge, the others show
    // corresponding rows, table boundaries and the elements that can actually scroll.
    for (const el of doc.querySelectorAll(
      '[data-slot^="page-shell-"], [data-slot^="card-"], [data-slot^="stat-"], th, [role=columnheader]'
    )) {
      if (!shown(el)) continue;
      const slot = el.dataset.slot;
      const box = rect(el);
      const rtl = win.getComputedStyle(el).direction === "rtl";
      if (el.matches("th, [role=columnheader]")) {
        const table = el.closest('table,[role=table],[role=grid]');
        onGuide("column", rtl ? box.right : box.left, box.top, 0, rect(table || el).bottom - box.top);
      } else if (["page-shell-content", "page-shell-header", "page-shell-filters"].includes(slot)) {
        const padding = parseFloat(win.getComputedStyle(el).paddingInlineStart) || 0;
        onGuide("column", rtl ? box.right - padding : box.left + padding, box.top, 0, box.height);
      } else if (["card-title", "card-description", "card-content", "card-footer",
        "stat-label", "stat-value", "stat-change", "stat-hint"].includes(slot)) {
        onGuide("row", box.left, slot === "card-footer" ? box.bottom : box.top, box.width, 0);
      }
    }
    for (const el of scrolls) {
      const { x, y, width, height } = rect(el);
      onGuide("scroll", x, y, width, height);
    }
  }
  return issues;
}

// Only run just after a keyboard step. The user can intentionally scroll away from a focused control.
export function focusVisibility(doc = document) {
  const el = doc.activeElement;
  if (!el || el === doc.body || el === doc.documentElement) return null;
  const win = doc.defaultView;
  const r = el.getBoundingClientRect();
  if (r.width <= 1 || r.height <= 1 || win.getComputedStyle(el).pointerEvents === "none") return null;
  const left = Math.max(0, r.left), right = Math.min(win.innerWidth, r.right);
  const top = Math.max(0, r.top), bottom = Math.min(win.innerHeight, r.bottom);
  if (right <= left || bottom <= top) return "outside viewport";
  for (const x of [0.5, 0.1, 0.9]) for (const y of [0.5, 0.1, 0.9]) {
    const hit = doc.elementFromPoint(left + x * (right - left), top + y * (bottom - top));
    if (hit && (el.contains(hit) || hit.contains(el) || hit.closest("label")?.control === el)) return null;
  }
  return "no visible focus sample";
}

/**
 * The preview runs on a different origin. Measure in its document and return plain boxes for
 * the dashboard to draw outside the iframe. No injected markers, clickable overlay or sample copy.
 * Dormant until the viewer asks. Coalesce render bursts without starving a busy page.
 */
export function setupLayoutLab(post, currentId) {
  let dispose, reveal;
  return function handle(msg) {
    if (msg?.type === "pottery:reveal-issue") { reveal?.(msg); return; }
    if (msg?.type !== "pottery:lab") return;
    dispose?.();
    dispose = reveal = undefined;
    if (!msg.revision) return;
    const html = document.documentElement;
    const beforeDir = html.getAttribute("dir");
    const beforeSize = html.style.fontSize;
    html.dir = msg.rtl ? "rtl" : "ltr";
    if (msg.large) html.style.fontSize = "200%";
    let timer, first, stale = false, previous, keys = false;
    let targets = [];
    reveal = request => {
      if (msg.id !== currentId() || request.revision !== msg.revision) return;
      const el = targets[request.index];
      if (el?.isConnected) el.scrollIntoView({ behavior: "instant", block: "center", inline: "nearest" });
    };
    function measure() {
      timer = first = undefined;
      if (stale || currentId() !== msg.id) return;
      const issues = [], guides = [];
      targets = [];
      let failed = !document.querySelector("#root > *, [data-base-ui-portal] [role=dialog], [data-base-ui-portal] [role=alertdialog]") ||
        !!document.querySelector("[data-pottery-error]");
      let count = 0;
      if (!failed) {
        try {
          count = measureLayout(document, (issue, nodes) => {
            if (issues.length === 30) return;
            const boxes = nodes.map(node => {
              const { x, y, width, height } = node.getBoundingClientRect();
              return { x, y, width, height };
            });
            issues.push({ ...issue, boxes });
            targets.push(nodes[1] ?? nodes[0]);
          }, (kind, x, y, width, height) => {
            if (guides.length >= 128 || x > innerWidth || x + width < 0 || y > innerHeight || y + height < 0) return;
            guides.push({ kind, x, y, width, height });
          }).length;
          const focus = keys && document.hasFocus() && focusVisibility(document);
          if (focus) {
            count++;
            if (issues.length < 30) {
              const el = document.activeElement;
              const { x, y, width, height } = el.getBoundingClientRect();
              issues.push({ severity: "error", rule: "focus-obscured", message: focus,
                nodes: [el.dataset.slot || el.localName], boxes: [{ x, y, width, height }] });
              targets.push(el);
            }
          }
        } catch {
          failed = true;
          issues.length = 0;
        }
      }
      const result = { type: "pottery:layout", id: msg.id, revision: msg.revision, width: innerWidth, height: innerHeight, failed, count, issues, guides };
      const next = JSON.stringify(result);
      if (next !== previous) post(result);
      previous = next;
    }
    const queue = event => {
      if (stale) return;
      if (event?.type === "keydown") keys = true;
      if (["pointerdown", "wheel", "touchstart"].includes(event?.type)) keys = false;
      const now = performance.now();
      first ??= now;
      clearTimeout(timer);
      timer = setTimeout(measure, Math.max(0, Math.min(120, first + 500 - now)));
    };
    const observer = new MutationObserver(queue);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["style", "class", "dir", "hidden", "data-state", "data-side", "aria-expanded", "aria-hidden", "open"] });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    observer.observe(html, { attributes: true });
    const sizes = new ResizeObserver(queue);
    sizes.observe(document.body);
    sizes.observe(html);
    const events = ["resize", "load", "scroll", "transitionend", "animationend", "focusin", "focusout", "keydown", "wheel", "pointerdown", "touchstart"];
    for (const event of events) window.addEventListener(event, queue, true);
    document.fonts?.ready.then(queue);
    queue();
    dispose = () => {
      stale = true;
      clearTimeout(timer);
      observer.disconnect();
      sizes.disconnect();
      for (const event of events) window.removeEventListener(event, queue, true);
      if (beforeDir === null) html.removeAttribute("dir");
      else html.setAttribute("dir", beforeDir);
      if (msg.large) html.style.fontSize = beforeSize;
    };
  };
}
