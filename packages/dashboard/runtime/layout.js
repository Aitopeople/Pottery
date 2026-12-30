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

  // Check the cell itself, not the width of an intentionally scrolling table.
  // One sample per table and rule keeps long datasets out of reports.
  for (const table of doc.querySelectorAll('table[data-slot="table"][data-density]')) {
    if (!shown(table)) continue;
    let tight, spill, stackedBadge;
    for (const cell of table.querySelectorAll(':scope > tbody > tr > td[data-slot="table-cell"]')) {
      if (cell.colSpan !== 1 || !shown(cell)) continue;
      const css = win.getComputedStyle(cell);
      if (!tight && !cell.hasAttribute("data-control") && (Math.min(parseFloat(css.paddingTop), parseFloat(css.paddingBottom)) < 1 ||
          Math.min(parseFloat(css.paddingLeft), parseFloat(css.paddingRight)) < 4)) tight = cell;
      if (!spill && css.overflowX === "visible" && cell.scrollWidth > cell.clientWidth + 1) spill = cell;
      if (!stackedBadge) {
        const badge = cell.querySelector(':scope > [data-slot="badge"]');
        if (badge && shown(badge)) {
          const style = win.getComputedStyle(badge);
          const height = badge.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
          if (height > parseFloat(style.lineHeight) * 2 + 1) stackedBadge = badge;
        }
      }
      if (spill && tight && stackedBadge) break;
    }
    if (stackedBadge) report("table-badge-wrap", "check badge wrapping beyond two lines", [table, stackedBadge], "warn");
    if (tight) report("table-spacing", "check table cell insets", [table, tight], "warn");
    if (spill) report("table-cell-overflow", "content extends beyond its column", [table, spill]);
  }

  for (const el of doc.querySelectorAll("main,main [class*='max-w-'],[data-slot=page-shell-content],[data-pottery-reading]")) {
    if (!shown(el) || (el.textContent || "").trim().length < 30) continue;
    if (el.matches("button,a,svg,input,span,img,[role=tab]")) continue;
    const style = win.getComputedStyle(el);
    if (style.writingMode !== "horizontal-tb") continue; // A vertical line is read down, not across.
    const em = parseFloat(style.fontSize);
    if (rect(el).width < 6 * em && el.parentElement?.clientWidth >= 12 * em)
      report("reading-width", "check reading width and theme aliases", [el], "warn");
  }
  // Local spacing and extra tracks can be intentional. Report geometry only.
  for (const section of doc.querySelectorAll("[data-slot=section] + [data-slot=section]")) {
    const owner = section.parentElement;
    if (!shown(section) || !shown(section.previousElementSibling) || !owner) continue;
    const parent = win.getComputedStyle(owner);
    if (!/^(inline-)?(grid|flex)$/.test(parent.display)) continue;
    if (parent.display.endsWith("flex") && !parent.flexDirection.startsWith("column")) continue;
    const gap = parseFloat(parent.rowGap);
    const margin = parseFloat(win.getComputedStyle(section).marginBlockStart);
    if (!(gap > 0 && margin > 0) || parent.writingMode !== "horizontal-tb") continue;
    const box = rect(section);
    // Shared row-gap is only evidence when there is a preceding row above this cell.
    const above = Array.from(owner.children).some(peer => {
      if (peer === section || !shown(peer) || ["absolute", "fixed"].includes(win.getComputedStyle(peer).position)) return false;
      const before = rect(peer);
      return before.right > box.left && before.left < box.right && before.bottom <= box.top - gap - margin + 1;
    });
    if (above)
      report("section-spacing", "row-gap " + gap + "px + margin " + margin + "px", [owner, section], "warn");
  }
  for (const grid of doc.querySelectorAll("[data-slot=grid]")) {
    if (!shown(grid)) continue;
    const style = win.getComputedStyle(grid);
    const tracks = style.gridTemplateColumns.match(/[\d.]+px/g) || [];
    const point = style.getPropertyValue("--ptry-grid-at").trim();
    const planned = grid.hasAttribute("data-grid-cascade")
      ? Number(style.getPropertyValue("--ptry-tracks"))
      : point && Number(grid.dataset.gridTracks?.split(" ")[Number(point)]);
    if (planned > 0 && tracks.length > planned)
      report("grid-tracks", planned + " → " + tracks.length, [grid], "warn");
    // A percentage gap resolves against the content box, along the inline axis.
    // Leave unresolved calc() and intrinsic expressions to geometry checks.
    const inline = style.writingMode.startsWith("horizontal") ? grid.clientWidth : grid.clientHeight;
    const available = inline - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
    const gap = style.columnGap;
    const pixels = gap.endsWith("%") ? available * parseFloat(gap) / 100
      : gap.endsWith("px") ? parseFloat(gap) : NaN;
    if (available > 0 && tracks.length > 1 && (tracks.length - 1) * pixels >= available)
      report("grid-gaps", "grid gaps consume the available width", [grid]);
  }
  for (const list of doc.querySelectorAll("[data-slot=tabs-list]")) {
    const tab = list.querySelector("[role=tab][aria-selected=true]");
    const marker = list.querySelector("[data-slot=tabs-indicator]");
    if (!shown(tab)) continue;
    const root = list.closest("[data-slot=tabs]");
    const selfPainted = root?.dataset.variant === "pill" ||
      (list.dataset.orientation === "horizontal" && ["wrap", "fit"].includes(list.dataset.layout));
    if (selfPainted) {
      const peer = list.querySelector('[role=tab][aria-selected=false]:not([aria-disabled=true]):not(:disabled)');
      if (shown(peer)) {
        const a = win.getComputedStyle(tab), b = win.getComputedStyle(peer);
        const same = ["backgroundColor", "color", "boxShadow", "fontWeight", "textDecorationLine", "borderBottomColor"]
          .every(key => a[key] === b[key]);
        if (same) report("tab-selection", "selected tab has no distinct style", [list, tab], "warn");
      }
      continue;
    }
    if (!marker || !marker.getClientRects().length || win.getComputedStyle(marker).visibility !== "visible") continue;
    const a = rect(tab), b = rect(marker);
    if (!b.width || !b.height || marker.getAnimations?.().some(anim => anim.playState === "running")) continue;
    if (b.right < a.left - 2 || b.left > a.right + 2 || b.top > a.bottom + 2 || b.bottom < a.top - 2)
      report("tab-marker", "selected tab and indicator are separated", [list, tab], "warn");
  }
  const dialogs = Array.from(doc.querySelectorAll('[role="dialog"],dialog[open],[role="alertdialog"]')).filter(shown);
  const top = dialogs.at(-1);
  if (top) {
    for (const button of top.querySelectorAll("button:not(:disabled):not([aria-disabled=true])")) {
      if (!shown(button) || win.getComputedStyle(button).pointerEvents === "none") continue;
      const box = rect(button);
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      if (x < 0 || y < 0 || x >= win.innerWidth || y >= win.innerHeight) continue;
      const hit = doc.elementFromPoint(x, y);
      if (hit && !top.contains(hit) && hit.closest("header,[data-slot=page-shell-header],[role=banner]")) {
        report("dialog-covered", "header covers a dialog action", [top, button]);
        break;
      }
    }
  }

  // A value can breach a card without ever reaching the viewport edge.
  // Test visible content, not shadows or full-bleed decorative boxes. A
  // nested scroller owns its contents, but its viewport must still fit.
  const ownerSelector = '[data-pottery-contain],[data-slot="card"],[data-slot="stat"],[data-slot="trace"],[data-slot="timeline-item"],[data-slot="masked-value"]';
  const content = 'a[href],button,input,textarea,select,[data-slot="number-roll"],[data-slot="badge"]';
  const range = doc.createRange();
  for (const owner of doc.querySelectorAll(ownerSelector)) {
    if (!shown(owner) || !owner.clientWidth) continue;
    const box = rect(owner);
    const style = win.getComputedStyle(owner);
    if (/auto|scroll/.test(style.overflowX) || style.display === "inline") continue;
    const scale = box.width / (owner.offsetWidth || box.width);
    const start = box.left + (owner.clientLeft + parseFloat(style.paddingLeft)) * scale;
    const end = box.left + (owner.clientLeft + owner.clientWidth - parseFloat(style.paddingRight)) * scale;
    let worst = 1, offender, outside = false;
    const innerLeft = box.left + owner.clientLeft * scale;
    const innerRight = innerLeft + owner.clientWidth * scale;
    const check = (el, bounds) => {
      const delta = Math.max(start - bounds.left, bounds.right - end);
      if (bounds.width <= 0 || delta <= 1) return;
      const escapes = bounds.left < innerLeft - 1 || bounds.right > innerRight + 1;
      if ((escapes && !outside) || (escapes === outside && delta > worst)) {
        outside = escapes;
        worst = delta;
        offender = el;
      }
    };
    const visit = el => {
      for (const child of el.childNodes) {
        if (child.nodeType === 3 && child.textContent.trim()) {
          range.selectNodeContents(child);
          check(el, range.getBoundingClientRect());
        }
        if (child.nodeType !== 1 || child.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
            child.matches("script,style,template,[hidden],[inert],[aria-hidden=true],.sr-only")) continue;
        const css = win.getComputedStyle(child);
        if (css.display === "none" || css.visibility === "hidden" || /absolute|fixed/.test(css.position)) continue;
        const scroll = /auto|scroll/.test(css.overflowX);
        const nested = child.matches(ownerSelector);
        const leaf = child.matches(content);
        if (scroll || nested || leaf) check(child, rect(child));
        if (!scroll && !nested && css.overflowX === "visible") visit(child);
      }
    };
    visit(owner);
    if (offender) {
      const strict = outside || owner.hasAttribute("data-pottery-contain");
      report("content-bounds", (outside ? "outside content area by " : "inside padding by ") +
        Math.ceil(worst) + "px", [owner, offender], strict ? "error" : "warn");
    }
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
    if (group.dataset.cardAlign === "compare" && group.querySelector(":scope > [data-unstyled]")) continue;
    if (stat && group.dataset.align === "independent") continue;
    const rows = [];
    for (const card of group.querySelectorAll(stat ? ':scope > [data-slot="stat"]' : ':scope > [data-slot="card"]')) {
      if (!shown(card) || card.hasAttribute("data-unstyled")) continue;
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
        if (delta > 1) report(stat ? "stat-alignment" : "card-alignment", slot + " Δ" + delta.toFixed(1) + "px", [parts[points.indexOf(Math.min(...points))], parts[points.indexOf(Math.max(...points))]], "warn");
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

// Check initial focus or a keyboard step. A later scroll away from the control may be deliberate.
export function focusVisibility(doc = document) {
  const el = doc.activeElement;
  if (!el || el === doc.body || el === doc.documentElement) return null;
  const win = doc.defaultView;
  const r = el.getBoundingClientRect();
  if (r.width <= 1 || r.height <= 1 || win.getComputedStyle(el).pointerEvents === "none") return null;
  let x0 = 0, x1 = win.innerWidth, y0 = 0, y1 = win.innerHeight;
  for (let node = el; node && node !== doc.body; node = node.parentElement) {
    const style = win.getComputedStyle(node);
    if (node !== el && style.display !== "contents") {
      const b = node.getBoundingClientRect();
      if (style.overflowX !== "visible" && node.clientWidth) {
        x0 = Math.max(x0, b.left + node.clientLeft);
        x1 = Math.min(x1, b.left + node.clientLeft + node.clientWidth);
      }
      if (style.overflowY !== "visible" && node.clientHeight) {
        y0 = Math.max(y0, b.top + node.clientTop);
        y1 = Math.min(y1, b.top + node.clientTop + node.clientHeight);
      }
    }
    if (style.position === "fixed") break;
  }
  const left = Math.max(x0, r.left), right = Math.min(x1, r.right);
  const start = Math.max(y0, r.top), end = Math.min(y1, r.bottom);
  if (right <= left || end <= start) return "outside viewport";
  // Sticky dialog bars are siblings, not clipping ancestors. Only subtract an edge
  // that actually paints over the control, never the bar containing focus.
  const inset = Math.min(1, (end - start) / 2);
  for (const y of [start + inset, end - inset]) {
    const bar = doc.elementFromPoint((left + right) / 2, y)?.closest("[data-dialog-edge]");
    if (!bar || bar.contains(el) || el.contains(bar) || win.getComputedStyle(bar).position !== "sticky") continue;
    const edge = bar.getBoundingClientRect();
    if (bar.dataset.dialogEdge === "top") y0 = Math.max(y0, edge.bottom);
    if (bar.dataset.dialogEdge === "bottom") y1 = Math.min(y1, edge.top);
  }
  const top = Math.max(y0, r.top), bottom = Math.min(y1, r.bottom);
  if (bottom <= top) return "no visible focus sample";
  // A single visible pixel is insufficient when the control would fit in the scrollport.
  if ((r.width <= x1 - x0 + 1 && right - left < r.width - 1) ||
      (r.height <= y1 - y0 + 1 && bottom - top < r.height - 1)) return "partially clipped";
  for (const x of [0.5, 0.1, 0.9]) for (const y of [0.5, 0.1, 0.9]) {
    const hit = doc.elementFromPoint(left + x * (right - left), top + y * (bottom - top));
    if (hit && (el.contains(hit) || hit.contains(el) || hit.closest("label")?.control === el)) return null;
  }
  return "no visible focus sample";
}

/** Find width transitions of rules that match this mounted preview. Container
 * width changes are estimates until the selected viewport is measured again. */
export function layoutBoundaries() {
  const entries = new Map();
  let partial = false, budget = 6000, initialSize;
  const numeric = value => parseFloat(value) || 0;
  const rootSize = numeric(getComputedStyle(document.documentElement).fontSize);
  function mediaUnit() {
    if (initialSize) return initialSize;
    let min = 0, max = innerWidth;
    for (let i = 0; i < 24; i++) {
      const mid = (min + max) / 2;
      if (matchMedia("(min-width:" + mid + "em)").matches) min = mid;
      else max = mid;
    }
    return initialSize = Math.round(innerWidth / min * 100) / 100;
  }
  function collect(rule, el) {
    const container = rule.constructor.name === "CSSContainerRule";
    let measured = innerWidth, size = rootSize;
    if (container) {
      let box = el.parentElement;
      for (; box; box = box.parentElement) {
        const s = getComputedStyle(box);
        if (!s.containerType.includes("size") || (rule.containerName && !s.containerName.split(/\s+/).includes(rule.containerName))) continue;
        measured = box.clientWidth - numeric(s.paddingLeft) - numeric(s.paddingRight);
        size = numeric(s.fontSize);
        break;
      }
      if (!box || measured <= 0) return;
    }
    const query = rule.conditionText;
    const matches = [...query.matchAll(/(?:^|[ (])((?:min-|max-)?(?:width|inline-size))\s*(:|[<>]=?)\s*(\d*\.?\d+)(px|rem|em)\b/g)];
    if (!matches.length || /(?:calc\(|\d(?:px|em|rem)\s*[<>])/.test(query)) partial = true;
    for (const [, axis, op, amount, unit] of matches) {
      const boundary = Number(amount) * (unit === "px" ? 1 : !container ? mediaUnit() : unit === "em" ? size : rootSize);
      const last = op === ">" || op === "<=" || axis.startsWith("max-") ? Math.floor(boundary) : Math.ceil(boundary) - 1;
      const before = Math.round(innerWidth + last - measured);
      if (before < 240 || before >= 2560) { partial = true; continue; }
      const item = { container, boundary: Math.round(boundary * 100) / 100, measured: Math.round(measured), before };
      entries.set(JSON.stringify(item), item);
    }
  }
  function visit(rules, active = [], parent = "") {
    for (const rule of rules) {
      if (--budget < 0) { partial = true; return; }
      const selector = rule.selectorText || parent;
      const query = /^(CSSMediaRule|CSSContainerRule)$/.test(rule.constructor.name) && /width|inline-size/.test(rule.conditionText);
      const next = query ? [...active, rule] : active;
      if (selector && next.length && (query || rule.style?.length)) {
        try {
          const elements = document.querySelectorAll(selector);
          for (const el of elements) {
            if (--budget < 0) { partial = true; return; }
            for (const current of next) collect(current, el);
          }
        } catch { partial = true; }
      }
      if (rule.cssRules?.length) visit(rule.cssRules, next, selector);
    }
  }
  for (const sheet of document.styleSheets) {
    if (sheet.disabled) continue;
    try { visit(sheet.cssRules); } catch { partial = true; }
  }
  return { partial: partial || entries.size > 24, items: [...entries.values()]
    .sort((a, b) => Math.abs(a.before - innerWidth) - Math.abs(b.before - innerWidth)).slice(0, 24) };
}

// Measure only immediate sibling controls with a common axis.
function controlGap(owner, hit, controls, visible) {
  const gaps = [];
  for (const sibling of [owner.previousElementSibling, owner.nextElementSibling]) {
    if (!sibling?.matches(controls) || !visible(sibling)) continue;
    const b = sibling.getBoundingClientRect();
    const dx = Math.max(hit.left - b.right, b.left - hit.right);
    const dy = Math.max(hit.top - b.bottom, b.top - hit.bottom);
    if (dx <= 0 || dy <= 0) gaps.push(Math.round(Math.max(dx, dy)));
  }
  return gaps.length ? Math.min(...gaps) : null;
}

// Only sample the focused control. Never activate a user's actions.
function focusSample(doc, owner, box) {
  if (doc.activeElement !== owner) return null;
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const dx = Math.max(0, box.width / 2 - 2), dy = Math.max(0, box.height / 2 - 2);
  let matched = 0;
  for (const [cx, cy] of [[x, y], [x - dx, y], [x + dx, y], [x, y - dy], [x, y + dy]]) {
    const top = doc.elementFromPoint(cx, cy);
    if (!top) return null;
    if (owner.contains(top)) matched++;
  }
  return matched;
}

// An optional, transient inventory for the open preview. Never send text, IDs or class names.
// Sample mounted regions and SVG controls only on demand. Keep product content in the frame.
function compositionSummary(doc) {
  const regions = [], icons = [];
  const theme = doc.defaultView.getComputedStyle(doc.documentElement);
  const rem = parseFloat(theme.fontSize);
  const canvases = ["sm", "md", "lg", "xl"].map(key => {
    const value = theme.getPropertyValue("--spacing-icon-" + key).trim();
    return value.endsWith("rem") ? parseFloat(value) * rem : value.endsWith("px") ? parseFloat(value) : NaN;
  }).filter(Number.isFinite);
  let partial = false, inspected = 0;
  const kinds = 'header,footer,aside,nav,section,[data-slot="sidebar-group"],[role="tree"]';
  const controls = 'button,a[href],[role="button"],[role="treeitem"],[role="tab"],[role="menuitem"],summary';
  const visible = el => el.getClientRects().length && !el.closest('[hidden],[inert],[aria-hidden="true"]') &&
    el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false;
  const kind = el => el?.matches('[data-slot="sidebar-group"]') ? "group" :
    el?.matches('[role="tree"]') ? "tree" : el?.localName ?? "other";
  const px = value => value.endsWith("px") ? Math.round(parseFloat(value)) : null;
  for (const el of doc.querySelectorAll(kinds + ',svg')) {
    if (++inspected > 600) { partial = true; break; }
    if (el.localName === "svg") {
      const owner = el.closest(controls);
      if (!owner || !visible(owner) || !el.getClientRects().length ||
        el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) continue;
      const box = el.getBoundingClientRect(), hit = owner.getBoundingClientRect();
      if (!box.width || !box.height || !hit.width || !hit.height) continue;
      const area = kind(owner.closest(kinds));
      const size = Math.round(Math.max(box.width, box.height));
      const target = Math.round(Math.min(hit.width, hit.height));
      const inner = owner.querySelector(':scope > [data-slot="button-surface"]');
      const surfaceBox = inner?.getBoundingClientRect() ?? hit;
      const surface = owner.matches('[data-slot="button"]:not([data-unstyled])')
        ? Math.round(Math.min(surfaceBox.width, surfaceBox.height)) : null;
      const marked = el.closest("[data-pottery-source]")?.getAttribute("data-pottery-source");
      const source = marked === "custom" ? "custom" : marked === "lucide" || el.classList.contains("lucide") ? "lucide" : "other";
      const scale = source !== "lucide" || !canvases.length || Math.abs(box.width - box.height) > 0.5
        ? null : canvases.some(value => Math.abs(value - box.width) < 0.5);
      const gap = controlGap(owner, hit, controls, visible);
      const matched = focusSample(doc, owner, hit);
      const group = icons.find(g => g.area === area && g.size === size && g.target === target &&
        g.surface === surface && g.source === source && g.scale === scale && g.gap === gap && g.matched === matched);
      if (group) group.count++;
      else if (icons.length < 16) icons.push({ area, size, surface, target, source, scale, gap, matched, count: 1 });
      else partial = true;
    } else if (visible(el)) {
      if (regions.length >= 16) { partial = true; continue; }
      const css = doc.defaultView.getComputedStyle(el), box = el.getBoundingClientRect();
      const layout = /flex|grid/.test(css.display);
      regions.push({ area: kind(el), width: Math.round(box.width), height: Math.round(box.height),
        row: layout ? px(css.rowGap) : null, column: layout ? px(css.columnGap) : null });
    }
  }
  return { regions, icons, partial };
}

const buttonVariants = new Set(["primary", "secondary", "soft", "text", "ghost", "danger", "custom"]);
function buttonSummary(doc) {
  const buckets = new Map();
  const result = { groups: [], bordered: 0, rowBorders: 0, icons: 0, pressed: 0, expanded: 0, busy: 0, disabled: 0 };
  for (const el of doc.querySelectorAll('[data-slot="button"]')) {
    if (el.closest('[hidden],[inert],[aria-hidden="true"]') || !el.getClientRects().length ||
        el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) continue;
    const box = el.getBoundingClientRect();
    const css = doc.defaultView.getComputedStyle(el.querySelector(':scope > [data-slot="button-surface"]') ?? el);
    if (!box.width || !box.height || css.visibility !== "visible" || css.opacity === "0") continue;
    const type = el.hasAttribute("data-unstyled") ? "unstyled" :
      buttonVariants.has(el.dataset.variant) ? el.dataset.variant : "unknown";
    const group = buckets.get(type) ?? { variant: type, total: 0, rows: 0 };
    const row = !!el.closest('tr,li,[role="row"],[role="listitem"]');
    group.total++;
    if (row) group.rows++;
    buckets.set(type, group);
    // Approximate four-sided borders separately from variant. Ignore focus outlines and shadows.
    if (["Top", "Right", "Bottom", "Left"].every(side => {
      const color = css["border" + side + "Color"];
      return parseFloat(css["border" + side + "Width"]) > 0 &&
        !["none", "hidden"].includes(css["border" + side + "Style"]) &&
        color !== css.backgroundColor && !/^(?:rgba\(.+,\s*0\)|.+\/\s*0%?\))$/.test(color);
    })) {
      result.bordered++;
      if (row) result.rowBorders++;
    }
    if (el.hasAttribute("data-icon-only")) result.icons++;
    if (el.getAttribute("aria-pressed") === "true") result.pressed++;
    if (el.getAttribute("aria-expanded") === "true") result.expanded++;
    if (el.getAttribute("aria-busy") === "true") result.busy++;
    if (el.matches(':disabled,[aria-disabled="true"],[data-disabled]')) result.disabled++;
  }
  result.groups = [...buckets.values()];
  return result;
}

/**
 * The preview runs on a different origin. Measure in its document and return plain boxes for
 * the dashboard to draw outside the iframe. No injected markers, clickable overlay or sample copy.
 * Dormant until the viewer asks. Coalesce render bursts without starving a busy page.
 */
export function setupLayoutLab(post, currentId) {
  let dispose, reveal;
  return function handle(msg) {
    if (msg?.id && msg.id === currentId() && (msg.type === "pottery:read-position" || msg.type === "pottery:apply-position")) {
      const el = document.scrollingElement;
      if (!el) return;
      const extent = Math.max(0, el.scrollHeight - el.clientHeight);
      if (msg.type === "pottery:read-position") {
        post({ type: "pottery:position", id: msg.id, request: msg.request,
          progress: extent ? Math.max(0, Math.min(1, el.scrollTop / extent)) : 0 });
      } else if (Number.isFinite(msg.progress)) {
        el.scrollTo({ top: extent * Math.max(0, Math.min(1, msg.progress)), behavior: "instant" });
      }
      return;
    }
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
    let targets = [], boundaries;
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
      if (msg.composition && !failed) result.composition = compositionSummary(document);
      if (msg.buttons && !failed) result.buttons = buttonSummary(document);
      if (msg.boundaries && !failed) result.boundaries = boundaries ??= layoutBoundaries();
      const next = JSON.stringify(result);
      if (next !== previous) post(result);
      previous = next;
    }
    const queue = event => {
      if (stale) return;
      if (!event?.type || ["resize", "load", "transitionend", "animationend"].includes(event.type)) boundaries = undefined;
      if (event?.type === "keydown") keys = true;
      if (["pointerdown", "wheel", "touchstart"].includes(event?.type)) keys = false;
      const now = performance.now();
      first ??= now;
      clearTimeout(timer);
      timer = setTimeout(measure, Math.max(0, Math.min(120, first + 500 - now)));
    };
    const observer = new MutationObserver(queue);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["style", "class", "dir", "hidden", "data-state", "data-side", "aria-expanded", "aria-hidden", "open",
        ...(msg.composition ? ["inert", "role", "href", "data-slot", "width", "height", "aria-current", "aria-selected"] : []),
        ...(msg.buttons ? ["inert", "role", "data-slot", "data-variant", "data-unstyled", "data-icon-only", "aria-pressed", "aria-busy", "disabled", "data-disabled", "aria-disabled"] : [])] });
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
