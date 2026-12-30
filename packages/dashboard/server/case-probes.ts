import type { VerificationCheck } from "@ptry/core";
import { expectedLabels } from "./case-schedule.js";
import { probeEffect } from "./case-effect-probes.js";
import type { CaseResult } from "./case-result.js";
import type { Condition, PwPage, VerifyRun } from "./verify.js";

type ProbeInput = Pick<VerifyRun, "canvases" | "findings" | "target"> & {
  page: PwPage;
  condition: Condition;
  checks: (VerificationCheck & { caseId: string })[];
  reset: () => Promise<void>;
};

type Probe = (input: ProbeInput) => Promise<string>;
class Mismatch extends Error {}
function assertCase(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Mismatch(detail);
}
function fixture(ok: unknown, detail: string): asserts ok {
  if (!ok) throw Error(detail);
}

const settle = (page: PwPage) => page.evaluate(() => new Promise<void>(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))), undefined);
async function focused(page: PwPage, selector: string) {
  return page.evaluate(sel => {
    const el = document.activeElement;
    if (!el?.matches(sel)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }, selector);
}
async function tabTo(page: PwPage, selector: string, limit: number) {
  for (let i = 0; i <= limit; i++) {
    if (await focused(page, selector)) return;
    if (i < limit) await page.keyboard.press("Tab");
  }
  throw new Mismatch("No unobscured keyboard focus on " + selector);
}
async function focus(page: PwPage, selector: string) {
  await page.locator(selector).evaluate(el => (el as HTMLElement).focus(), undefined, { timeout: 1000 });
  fixture(await focused(page, selector), "Could not focus " + selector);
}

async function cardFrame({ page }: ProbeInput) {
  const cards = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-slot=card]')].map(card => {
    const box = card.getBoundingClientRect();
    const nodes = [...card.querySelectorAll<HTMLElement>("[data-slot=card-title],[data-slot=card-description],button")];
    return { count: nodes.length, actions: nodes.filter(n => n.matches("button")).length, clipped: nodes.filter(n => {
      const r = n.getBoundingClientRect();
      return !r.width || !r.height || n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1 ||
        r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1;
    }).length };
  }), undefined);
  fixture(cards.length && cards.some(c => c.actions), "Expected a card with an action");
  assertCase(cards.every(c => c.count && !c.clipped), JSON.stringify(cards));
  await tabTo(page, "[data-slot=card] button", 2);
  return JSON.stringify(cards);
}

async function cardRows({ page }: ProbeInput) {
  const rows = await page.evaluate(() => [...document.querySelectorAll("[data-card-align] > [data-slot=card]")].map(el => {
    const rect = el.getBoundingClientRect();
    const content = el.querySelector("[data-slot=card-content]")?.getBoundingClientRect();
    const action = el.querySelector("[data-slot=card-footer] button")?.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, value: content?.top, action: action?.top, end: action?.bottom };
  }), undefined);
  fixture(rows.length === 2, "Expected two comparable cards");
  const [a, b] = rows;
  const actual = JSON.stringify(rows);
  for (const r of rows) assertCase(r.value !== undefined && r.action !== undefined && r.end !== undefined &&
    r.top <= r.value && r.value < r.action && r.action < r.end && r.end <= r.bottom + 1, actual);
  if (Math.abs(a.top - b.top) <= 1) {
    assertCase(Math.abs(a.value! - b.value!) <= 1 && Math.abs(a.action! - b.action!) <= 1, actual);
  } else assertCase(a.bottom <= b.top + 1, actual);
  return actual;
}

async function cardActions({ page }: ProbeInput) {
  const button = "[data-slot=card-footer] button";
  const count = await page.evaluate(sel => {
    const actions = [...document.querySelectorAll<HTMLElement>(sel)];
    actions.forEach((el, i) => {
      el.dataset.probeIndex = String(i);
      el.addEventListener("click", () => el.dataset.probeHits = String(Number(el.dataset.probeHits || 0) + 1));
    });
    return actions.length;
  }, button);
  fixture(count === 2, "Expected two distinct card actions");
  for (let i = 0; i < count; i++) {
    const sel = button + '[data-probe-index="' + i + '"]';
    await tabTo(page, sel, 1);
    assertCase(await page.evaluate(selector => document.querySelector(selector)?.matches(":focus-visible"), sel), "Missing keyboard focus");
    await page.keyboard.press("Enter");
    const hits = () => page.evaluate(selector => [...document.querySelectorAll<HTMLElement>(selector)].map(el => Number(el.dataset.probeHits || 0)), button);
    const expected = (n: number) => (j: number, k: number) => j === (k < i ? 2 : k === i ? n : 0);
    assertCase((await hits()).every(expected(1)), "Keyboard activation reached the wrong action");
    await page.locator(sel).click({ timeout: 1200 });
    assertCase((await hits()).every(expected(2)), "Pointer activation reached the wrong action");
  }
  return "Each of two actions received one Enter activation and one pointer click with visible keyboard focus";
}

async function pendingOrder({ page }: ProbeInput) {
  const snapshot = () => page.evaluate(() => {
    const table = document.querySelector("table");
    return {
      busy: table?.getAttribute("aria-busy") === "true",
      sort: table?.querySelector("th:last-child")?.getAttribute("aria-sort"),
      rows: [...document.querySelectorAll("table tbody tr")].map(row => ({
        id: row.querySelector("td:first-child")?.textContent?.trim(), value: Number(row.querySelector("td:last-child")?.textContent?.trim()),
      })),
    };
  }, undefined);
  const before = await snapshot();
  fixture(!before.busy && before.rows.length >= 2 && before.rows.every(r => r.id && Number.isFinite(r.value)), "Need numeric sort data before the request");
  const ids = before.rows.map(r => r.id);
  await page.locator("table thead th:last-child button").click({ timeout: 1200 });
  const pending = await snapshot();
  assertCase(pending.busy && pending.sort === "descending" && !pending.rows.some(r => ids.includes(r.id)), "Expected busy skeleton rows and pending sort");
  await page.waitForFunction("document.querySelector('table[aria-busy=true]') === null", null, { timeout: 3000 });
  const after = await snapshot();
  const expected = before.rows.toSorted((a, b) => b.value - a.value).map(r => r.id);
  const actual = JSON.stringify({ before: ids, pending: pending.busy, after: after.rows.map(r => r.id), sort: after.sort });
  assertCase(after.sort === "descending" && after.rows.length === expected.length && after.rows.every((r, i) => r.id === expected[i]), actual);
  return actual;
}

async function columns({ page }: ProbeInput) {
  const selector = "table th:nth-child(2) [role=separator]";
  const inspect = () => page.evaluate(sel => {
    const heads = [...document.querySelectorAll("table thead th")].map(el => el.getBoundingClientRect());
    const rows = [...document.querySelectorAll("table tbody tr")];
    return { size: Number(document.querySelector(sel)?.getAttribute("aria-valuenow")), width: heads[1]?.width,
      aligned: heads.length > 1 && rows.length > 0 && rows.every(row => {
        const cells = [...row.querySelectorAll("td")];
        return cells.length === heads.length && cells.every((el, i) => {
          const r = el.getBoundingClientRect();
          return Math.abs(r.left - heads[i].left) <= 1 && Math.abs(r.right - heads[i].right) <= 1;
        });
      }) };
  }, selector);
  const before = await inspect();
  fixture(before.size > 0 && before.width > 0, "Expected resizable data columns");
  await focus(page, selector);
  await page.keyboard.press("Shift+ArrowRight");
  await settle(page);
  const after = await inspect();
  const actual = JSON.stringify({ before, after });
  assertCase(before.aligned && after.aligned && after.size > before.size && after.width > before.width && await focused(page, selector), actual);
  return actual;
}

async function dialog({ page }: ProbeInput) {
  const title = await page.evaluate(() => {
    const el = document.querySelector("[role=dialog] [data-dialog-edge=top]");
    const r = el?.getBoundingClientRect();
    return !!el?.textContent?.trim() && !!r && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
  }, undefined);
  assertCase(title, "Dialog title is missing or outside the viewport");
  await tabTo(page, "[role=dialog] [data-dialog-edge=bottom] button:last-child", 5);
  await page.keyboard.press("Escape");
  await page.waitForFunction("!document.querySelector('[role=dialog]')", null, { timeout: 1500 });
  assertCase(await focused(page, "#root button"), "Dialog closed without restoring trigger focus");
  return "Visible title, reached the last action and Escape restored trigger focus";
}

async function tabs({ page }: ProbeInput) {
  const selected = () => page.evaluate(() => {
    const active = document.querySelectorAll('[role=tab][aria-selected=true]');
    const panel = document.getElementById(active[0]?.getAttribute("aria-controls") || "");
    const visible = [...document.querySelectorAll('[role=tabpanel]')].filter(el => el.getClientRects().length);
    if (active.length === 1 && visible.length === 1 && visible[0] === panel) return active[0].id;
  }, undefined);
  await tabTo(page, "[role=tab][aria-selected=true]", 1);
  const first = await selected();
  assertCase(first, "Initial tab has no associated visible panel");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await settle(page);
  const second = await selected();
  assertCase(second && second !== first, "ArrowRight and Enter did not select the next panel");
  await page.keyboard.press("End");
  assertCase(await focused(page, "[role=tab][aria-disabled=true]"), "Disabled tab is no longer focusable");
  await page.keyboard.press("Enter");
  assertCase(await selected() === second, "Disabled tab changed the visible panel");
  return "Two distinct active panels, disabled tab took focus but did not change selection";
}

async function toast({ page }: ProbeInput) {
  const root = "[role=region] [data-slot=toast][role=dialog]";
  fixture(await page.evaluate(sel => !!document.querySelector(sel), root), "Expected a toast with an action");
  assertCase(await page.evaluate(sel => {
    const toast = document.querySelector(sel);
    return !!toast?.textContent?.trim() && !!toast.closest("[role=region][aria-label]") &&
      !!document.getElementById(toast.getAttribute("aria-labelledby") || "")?.textContent?.trim();
  }, root), "Toast or notification region lacks an accessible name");
  await page.keyboard.press("F6");
  await tabTo(page, root + " button:not([aria-label])", 3);
  await page.keyboard.press("Enter");
  await page.waitForFunction("!document.querySelector('[data-slot=toast]')", null, { timeout: 1500 });
  return "Named region and toast, F6 and Tab reached the action, Enter dismissed the toast";
}

async function marquee({ page, target }: ProbeInput) {
  const state = await page.evaluate(() => {
    const root = document.querySelector("[data-slot=marquee]");
    const lists = [...document.querySelectorAll("[data-slot=marquee-list]")];
    const items = [...(lists[0]?.querySelectorAll("li") ?? [])];
    const links = items.filter(item => item.querySelector("a[href]"));
    return { count: items.length, links: links.length, focused: !!root?.querySelector("a:focus"),
      readable: items.every(el => !!el.textContent?.trim() && el.getBoundingClientRect().width > 0),
      stationary: lists.length === 1 && !root?.hasAttribute("data-playing") &&
        !lists[0].getAnimations().some(a => a.playState === "running"), reduced: root?.hasAttribute("data-reduced") };
  }, undefined);
  const actual = JSON.stringify(state);
  fixture(state.count > 0, "Missing marquee items");
  assertCase(state.stationary && state.readable, actual);
  if (target.endsWith("::FocusedLink")) assertCase(state.links === state.count && state.focused, actual);
  else assertCase(state.reduced, actual);
  return actual;
}

// These contracts use fixed fixtures. Never impose their alignment or proportions on arbitrary screens.
async function layout({ page, target }: ProbeInput) {
  const name = target.split("/").at(-1)!.split(".stories.")[0];
  const story = target.split("::")[1];
  if ((name === "grid" && ["Container", "IndependentAxes", "CustomTracks", "FluidTracks"].includes(story)) ||
      (name === "stack" && story === "LocalAlignment")) {
    // Measure the fixture's own query boundary, independent of the page. Put
    // the original inline style back before screenshots or other probes run.
    const samples = await page.evaluate(({ name, story }) => {
      const el = document.querySelector<HTMLElement>("[data-slot=" + name + "]");
      const frame = el?.parentElement;
      if (!el || !frame) return;
      const before = frame.getAttribute("style");
      try {
        return [32, 48, 64].map(width => {
          frame.style.setProperty("width", width + "rem", "important");
          frame.style.setProperty("max-width", "none", "important");
          frame.style.setProperty("flex", "none", "important");
          const css = getComputedStyle(el);
          const x = parseFloat(css.columnGap), y = parseFloat(css.rowGap);
          const tracks = css.gridTemplateColumns.split(" ").map(parseFloat);
          const md = width >= 42, lg = width >= 56;
          let ok = x > 0 && y > 0;
          if (name === "stack") {
            ok &&= css.flexDirection === (md ? "row" : "column") && css.alignItems === (md ? "baseline" : "center") &&
              css.justifyContent === "space-between" && x > y;
          } else {
            const count = story === "CustomTracks" ? 2 : lg ? (story === "Container" ? 12 : 3) : md ? 2 : 1;
            ok &&= tracks.length === count && tracks.every(n => n > 0);
            if (story === "IndependentAxes") ok &&= css.justifyItems === (lg ? "end" : md ? "center" : "stretch") && y > x;
            if (story === "CustomTracks" || (story === "FluidTracks" && count === 2)) ok &&= Math.abs(tracks[0] - 2 * tracks[1]) <= 1;
            if (story === "FluidTracks" && !md) ok &&= x === 16;
          }
          return { width, x, y, columns: tracks.length, direction: css.flexDirection, ok };
        });
      } finally {
        if (before === null) frame.removeAttribute("style");
        else frame.setAttribute("style", before);
      }
    }, { name, story });
    fixture(samples, "Missing query boundary");
    const actual = JSON.stringify(samples);
    assertCase(samples.every(sample => sample.ok), actual);
    return actual;
  }
  if (name === "chart") {
    await page.locator("[data-slot=chart-group] button").click({ timeout: 1200 });
    await settle(page);
  }
  const result = await page.evaluate(({kind, story}) => {
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
    const slot = (key: string) => all("[data-slot=" + key + "]");
    const nodes = kind === "typography" ? all("#root p, #root span").filter(el => /[가-힣]/.test(el.textContent || ""))
      : slot(kind);
    const element = nodes[0];
    if (!element) return;
    const children = (el: HTMLElement) => Array.from(el.children) as HTMLElement[];
    const box = (el: HTMLElement) => el.getBoundingClientRect();
    const visible = (el: HTMLElement) => box(el).width > 0 && box(el).height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const readable = (el: HTMLElement) => visible(el) && !!el.innerText.trim() && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
    const inside = (parent: HTMLElement, el: HTMLElement) => box(el).left >= box(parent).left - 1 && box(el).right <= box(parent).right + 1;
    const within = (el: HTMLElement) => visible(el) && inside(el.parentElement!, el);
    const r = box(element);
    const style = getComputedStyle(element);
    const items = children(element);
    const first = items[0];
    const last = items.at(-1)!;
    const report = (ok: boolean, values: object = {}) => ({ ok, values: { count: nodes.length, width: r.width, height: r.height, ...values } });
    const close = (a: number, b: number) => Math.abs(a - b) <= 1;
    switch (kind) {
      case "alert": {
        const roles = nodes.map(el => el.getAttribute("role"));
        return report(roles.includes("alert") && roles.includes("status") && nodes.every(el => readable(el) &&
          !!el.querySelector("[aria-hidden=true]") && !!el.querySelector(":scope > div")?.textContent?.trim()), { roles });
      }
      case "aspect-ratio": return report(within(element) && close(r.width * 9 / 16, r.height), { ratio: r.width / r.height });
      case "badge": return report(within(element) && readable(element));
      case "box": {
        const x = parseFloat(style.paddingLeft), y = parseFloat(style.paddingTop);
        return report(x > 0 && y > 0 && close(x, parseFloat(style.paddingRight)) && close(y, parseFloat(style.paddingBottom))
          && close(box(last).left, r.left + x) && close(box(last).right, r.right - x) && items.every(el => inside(element, el)), { x, y });
      }
      case "bubble": return report(readable(element) && within(element) && element.innerText.includes("https://"));
      case "button": {
        const disabled = nodes.filter(el => el.matches("button:disabled"));
        let hits = 0;
        for (const el of disabled) {
          el.addEventListener("click", () => hits++, { once: true });
          el.click();
        }
        return report(disabled.length > 0 && hits === 0 && disabled.every(el => el.matches(":disabled"))
          && nodes.every(el => readable(el) && within(el)), { disabled: disabled.length, hits });
      }
      case "center": {
        const range = document.createRange();
        range.selectNodeContents(element);
        const child = range.getBoundingClientRect();
        const dx = child.x + child.width / 2 - (r.x + r.width / 2);
        const dy = child.y + child.height / 2 - (r.y + r.height / 2);
        return report(child.width > 0 && child.height > 0 && Math.abs(dx) <= 1 && Math.abs(dy) <= 2, { dx, dy });
      }
      case "chart": {
        const marks = all(".recharts-bar-rectangle path");
        const heights = marks.map(el => box(el).height);
        const data = [18, 24, 21, 30, 27];
        const alternative = slot("chart-values")[0] ?? document.querySelector("dl");
        const cells = Array.from(alternative?.querySelectorAll("dd") ?? []);
        const ticks = all("[data-slot=chart] svg text").filter(el => /[a-z가-힣]/i.test(el.textContent || "")).map(el => box(el));
        const ratio = heights[0] / data[0];
        return report(ratio > 0 && heights.length === data.length && data.every((v, i) => close(heights[i], v * ratio)
          && Number(cells[i]?.textContent) === v) && ticks.length > 0 && ticks.every((tick, i) =>
          tick.x >= r.x - 1 && tick.right <= r.right + 1 && (!i || tick.x >= ticks[i - 1].right)), { heights, values: cells.length, ticks: ticks.length });
      }
      case "container": {
        const widths = nodes.map(el => box(el).width);
        return report(nodes.length > 1 && nodes.every(el => {
          const max = getComputedStyle(el).maxWidth;
          return within(el) && (max === "none" || !max.endsWith("px") || box(el).width <= parseFloat(max) + 1);
        }), { widths });
      }
      case "description-list": {
        const terms = all("[data-slot=description-list] dt");
        return report(terms.length > 0 && terms.every(el => el.nextElementSibling?.matches("dd") &&
          readable(el) && readable(el.nextElementSibling as HTMLElement)), { terms: terms.length });
      }
      case "direction": {
        const tabs = all("[data-slot=direction] [role=tab]");
        return report(tabs.length === 2 && style.direction === "rtl" && box(tabs[0]).left > box(tabs[1]).left, { dir: style.direction });
      }
      case "flex": return report(items.length === 2 && style.justifyContent === "space-between" && close(box(first).left, r.left) &&
        close(box(last).right, r.right) && box(first).right <= box(last).left);
      case "grid": {
        const columns = style.gridTemplateColumns.split(" ").length;
        const gap = parseFloat(style.columnGap);
        return report(gap > 0 && items.every(within) && (columns === 12
          ? close(box(first).top, box(last).top) && close(box(last).left - box(first).right, gap)
          : columns === 4 && close(box(last).top - box(first).bottom, parseFloat(style.rowGap))), { columns, gap });
      }
      case "item": {
        const action = element.querySelector("button");
        return report(items.length >= 3 && !!action && readable(action) && items.every(within) &&
          !!items[1].innerText.trim() && !!items.at(-1)?.contains(action));
      }
      case "meter": {
        const track = items[1];
        const fill = box(children(track)[0]).width;
        const value = Number(element.getAttribute("aria-valuenow"));
        return report(value === 72 && readable(first) && fill > 0 && close(fill, box(track).width * value / 100), { fill, value });
      }
      case "section": {
        if (nodes.length < 2) return;
        const gap = box(nodes[1]).top - r.bottom;
        element.parentElement!.setAttribute("data-space-sections", "");
        const ownedGap = box(nodes[1]).top - r.bottom;
        return report(gap > 0 && close(ownedGap, 0) && nodes.every(within), { gap, ownedGap });
      }
      case "simple-grid": {
        const tracks = nodes.map(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
        return report(nodes.length > 1 && nodes.every((el, i) => children(el).length > 0 && children(el).every(child => within(child) && readable(child))
          && (!i || tracks[i] <= tracks[i - 1])), { tracks });
      }
      case "spacer": {
        const prev = element.previousElementSibling as HTMLElement, next = element.nextElementSibling as HTMLElement;
        const parent = element.parentElement!;
        const before = box(parent).width;
        parent.style.width = Math.max(200, before - 48) + "px";
        const after = box(element).width;
        const ok = before > box(parent).width && after < r.width && readable(prev) && readable(next) && box(prev).right <= box(next).left;
        return report(ok, { after });
      }
      case "typography": {
        const range = document.createRange();
        range.selectNodeContents(element);
        const lines = range.getClientRects().length;
        return report(readable(element) && lines > 1, { lines, tag: element.tagName });
      }
      case "stack":
      case "wrap": {
        const gap = parseFloat(style.columnGap);
        const rowGap = parseFloat(style.rowGap);
        const ordered = items.every((el, i) => {
          if (!i) return true;
          const a = box(items[i - 1]), b = box(el);
          return b.top >= a.bottom - 1 ? b.top >= a.bottom + rowGap - 1 : b.left >= a.right + gap - 1;
        });
        const axis = kind !== "stack" || style.flexDirection === (story === "Column" ? "column" : "row");
        return report(axis && gap > 0 && rowGap > 0 && items.length > 1 && items.every(within) && ordered, { gap, rowGap, items: items.length });
      }
    }
  }, { kind: name, story });
  fixture(result, "No matching " + name + " fixture");
  const actual = JSON.stringify(result.values);
  assertCase(result.ok, actual);
  return actual;
}

async function scroller({ page, target }: ProbeInput) {
  const table = target.includes("table.stories.");
  const result = await page.evaluate(mode => {
    const horizontal = mode !== "list";
    const selector = mode === "code" ? "pre" : mode === "list" ? "[data-slot=scroll-area-viewport]" : "[data-slot=table-container]";
    const area = document.querySelector<HTMLElement>(selector);
    if (!area) return;
    const max = horizontal ? area.scrollWidth - area.clientWidth : area.scrollHeight - area.clientHeight;
    if (horizontal) area.scrollLeft = max;
    else area.scrollTop = max;
    const position = horizontal ? area.scrollLeft : area.scrollTop;
    const heads = Array.from(area.querySelectorAll("thead th"));
    const rows = Array.from(area.querySelectorAll("tbody tr"));
    const tableOk = mode !== "table" || (heads.length > 1 && rows.length > 0 && heads.every((head, i) => {
      const rect = head.getBoundingClientRect();
      return !!head.textContent?.trim() && rows.every(row => {
        const cell = row.querySelectorAll("td")[i]?.getBoundingClientRect();
        return cell && Math.abs(cell.left - rect.left) < 1 && Math.abs(cell.right - rect.right) < 1;
      });
    }));
    const last = area.querySelector("li:last-child");
    const reached = mode !== "list" || (!!last && last.getBoundingClientRect().bottom <= area.getBoundingClientRect().bottom + 1);
    return { max, position, tableOk, reached, pageOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
  }, table ? "table" : target.includes("code-block.stories.") ? "code" : "list");
  fixture(result, "Expected internal scrolling area");
  const actual = JSON.stringify(result);
  assertCase(result.max > 0 && Math.abs(result.position - result.max) <= 1 && !result.pageOverflow && result.tableOk && result.reached, actual);
  return actual;
}

async function drag({ page }: ProbeInput) {
  const centers = await page.evaluate(() => ["[data-drag-handle]", "[data-drop-zone=B]"].map(selector => {
    const rect = document.querySelector(selector)?.getBoundingClientRect();
    return rect ? [rect.x + rect.width / 2, rect.y + rect.height / 2] : null;
  }), undefined);
  const [a, b] = centers;
  const mouse = page.mouse as PwPage["mouse"] & {down(): Promise<void>; up(): Promise<void>};
  fixture(a && b, "Drag source or destination unavailable");
  await mouse.move(a[0], a[1]);
  await mouse.down();
  try {
    await mouse.move(b[0], b[1], { steps: 8 });
    await settle(page);
  } finally { await mouse.up(); }
  await settle(page);
  const result = await page.evaluate(() => document.querySelector("[data-drag-item=item]")?.closest("[data-drop-zone]")?.getAttribute("data-drop-zone"), undefined);
  assertCase(result === "B", "Pointer drag ended at " + result);
  return "Moved item to zone B by pointer";
}

async function retry({ page }: ProbeInput) {
  // The authored flow reaches the retry action only after observing an error.
  const state = await page.evaluate(() => {
    const bar = document.querySelector("[data-slot=filter-bar]");
    const value = bar?.querySelector<HTMLInputElement>("input")?.value.trim();
    return { hasValue: !!value, applied: !!value && [...(bar?.querySelectorAll("button") ?? [])]
      .some(el => el.getAttribute("aria-label")?.includes(value)), error: !!bar?.querySelector("[role=alert]") };
  }, undefined);
  fixture(state.hasValue, "Retry fixture not populated");
  assertCase(state.applied && !state.error, JSON.stringify(state));
  return JSON.stringify(state);
}

async function messages({ page }: ProbeInput) {
  const inspect = () => page.evaluate(() => {
    const log = document.querySelector<HTMLElement>("[data-slot=message-scroller]");
    const items = log?.firstElementChild?.children;
    return log && items?.length ? { top: items[0].getBoundingClientRect().y, length: items.length,
      left: log.scrollHeight - log.clientHeight - log.scrollTop } : null;
  }, undefined);
  await page.evaluate(() => document.querySelector("[data-slot=message-scroller]")?.scrollTo(0, 0), undefined);
  await settle(page);
  const before = await inspect();
  fixture(before && before.left > 24, "Not enough history to scroll away from the newest item");
  await page.locator("#root > div > button:last-child").click({ timeout: 1500 });
  await settle(page);
  const after = await inspect();
  const actual = JSON.stringify({ before, after });
  assertCase(after && after.length === before.length + 1 && Math.abs(before.top - after.top) <= 1, actual);
  return actual;
}

async function overflow({ page }: ProbeInput) {
  const trigger = "[data-slot=overflow-row] button:not([data-overflow-id])";
  if (await page.locator(trigger).isVisible()) {
    await page.locator(trigger).click({ timeout: 1200 });
    await settle(page);
  }
  const actions = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-overflow-id]")]
    .filter(el => el.getClientRects().length && !el.closest("[inert]")).map(el => el.dataset.overflowId).sort(), undefined);
  const actual = JSON.stringify(actions);
  assertCase(actual === JSON.stringify(["copy", "download", "history", "rename", "share"]), actual);
  return actual;
}

async function navigation({ page, target }: ProbeInput) {
  const shell = target.includes("page-shell.stories.");
  const selector = shell ? "[data-slot=page-shell-header] button" : "[data-slot=sidebar] a";
  const count = await page.evaluate(sel => {
    const controls = [...document.querySelectorAll<HTMLElement>(sel)].filter(n => n.getClientRects().length);
    controls.forEach((el, idx) => el.dataset.probeTab = String(idx));
    return controls.length;
  }, selector);
  fixture(count > 0, "Expected visible navigation or actions");
  if (shell) assertCase(await page.evaluate(() => !!document.querySelector("main h1")?.textContent?.trim()
    && !!document.querySelector("[data-slot=page-shell-content]")?.getClientRects().length, undefined), "Missing heading or content");
  for (let i = 0; i < count; i++) await tabTo(page, '[data-probe-tab="' + i + '"]', i === 0 ? 3 : 1);
  return "Reached " + count + " visible actions in order";
}

async function panel({ page, target }: ProbeInput) {
  const sheet = target.includes("sheet.stories.");
  const sel = sheet ? "[data-slot=sheet]" : "[data-slot=popover]";
  const fits = await page.evaluate(({ selector, edge }) => {
    const panel = document.querySelector(selector)?.getBoundingClientRect();
    return panel && panel.width > 0 && panel.height > 0 && panel.left >= -1 && panel.top >= -1 &&
      panel.bottom <= innerHeight + 1 && panel.right <= innerWidth + 1 && (!edge || Math.abs(panel.right - innerWidth) <= 1);
  }, { selector: sel, edge: sheet });
  fixture(fits !== undefined, "Open panel unavailable");
  assertCase(fits, "Panel exceeds its viewport or expected edge");
  await page.keyboard.press("Escape");
  await page.waitForFunction("!document.querySelector('" + sel + "')", null, { timeout: 1500 });
  assertCase(await focused(page, "#root button"), "Missing trigger focus after Escape");
  return "Panel fits and Escape restored trigger focus";
}

async function selectOption({ page }: ProbeInput) {
  const trigger = "[role=combobox]";
  await tabTo(page, trigger, 1);
  await page.keyboard.press("Enter");
  await page.waitForFunction("document.querySelector('[role=option]')", null, { timeout: 1500 });
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  // The popup can report closed before the portal restores focus to the trigger.
  await page.waitForFunction("document.querySelector('[role=combobox][aria-expanded=false]:focus')", null, { timeout: 1500 });
  await settle(page);
  const value = await page.evaluate(sel => document.querySelector(sel)?.textContent?.trim(), trigger);
  assertCase(value && await focused(page, trigger), "Selection lost the trigger or its focus");
  await page.keyboard.press("Space");
  await page.waitForFunction("document.querySelector('[role=combobox][aria-expanded=true]')", null, { timeout: 1500 });
  const retained = await page.evaluate(text => {
    const selected = document.querySelectorAll('[role=option][aria-selected=true]');
    return selected.length === 1 && selected[0].textContent?.trim() === text && selected[0] === [...document.querySelectorAll("[role=option]")].at(-1);
  }, value);
  assertCase(retained, "Last option was not selected after reopening");
  return "Last option selected, focus returned to trigger, selection survived reopening";
}

async function steps({ page }: ProbeInput) {
  const step = "[data-slot=stepper] li";
  const state = () => page.evaluate(sel => [...document.querySelectorAll(sel)].map(item => ({
    current: item.getAttribute("aria-current") === "step", button: !!item.querySelector("button"), name: !!item.textContent?.trim(),
  })), step);
  const before = await state();
  const active = before.findIndex(item => item.current);
  fixture(active > 0, "Expected current and completed steps");
  assertCase(before.every((s, i) => s.name && s.button === (i < active)), "Unexpected selectable step");
  await page.locator(step + ":first-child button").click({ timeout: 1500 });
  const after = await state();
  assertCase(after.length === before.length && after[0].current && after.every(s => !s.button), "First step did not become current");
  return "Selectable steps moved current position from " + (active + 1) + " to 1";
}

async function multiline({ page }: ProbeInput) {
  const text = "first\nsecond\nthird\nfourth";
  await page.locator("textarea").fill(text, { timeout: 1500 });
  await page.keyboard.press("Control+End");
  await settle(page);
  const ok = await page.evaluate(value => {
    const el = document.querySelector("textarea");
    return el && el.value === value && el.selectionEnd === value.length && el.scrollHeight - el.clientHeight <= el.scrollTop + 1;
  }, text);
  assertCase(ok && await focused(page, "textarea"), "Last line or caret not reachable");
  return "Four lines preserved with caret at end";
}

async function toolbar({ page, target }: ProbeInput) {
  const sel = "[role=toolbar] button";
  await tabTo(page, sel + ":first-child", 1);
  await settle(page);
  await page.keyboard.press("ArrowRight");
  await settle(page);
  assertCase(await focused(page, sel + ":nth-child(2)"), "Right arrow did not reach second tool");
  if (target.endsWith("::Disabled")) {
    await page.evaluate(() => {
      const el = document.activeElement!;
      el.addEventListener("click", () => el.setAttribute("data-probe-click", ""));
    }, undefined);
    await page.keyboard.press("Enter");
    assertCase(await focused(page, sel + "[aria-disabled=true]:not([data-probe-click])"), "Disabled action fired");
    await page.keyboard.press("ArrowRight");
    await settle(page);
    assertCase(await focused(page, sel + ":last-child"), "Right arrow couldn't leave disabled tool");
    return "Arrow navigation reached all three actions and the disabled action did not fire";
  }
  return "Right arrow moved visible focus from first tool to second";
}


const recipes = new Set([
  "art-stage", "edge-glint", "motion-config", "motion-highlight", "number-roll", "parallax-depth", "route-transition",
  "scene-expand", "scene-horizontal", "scene-shader", "scene-stack", "scene-steps", "scene-text-scrub",
  "scroll-progress", "scroll-reveal", "scroll-scene", "section-tone-shift", "split-text", "spotlight-card", "tilt-card",
]);

async function recipe({ page, condition, findings }: ProbeInput, id: string) {
  const [kind, mode] = id.split(".");
  const reduced = mode === "reduced";
  const failure = findings.find(f => f.severity === "error" && (f.kind === "effect-idle" || f.kind === "effect-compile"));
  if (failure) throw new Mismatch(failure.message);
  const slot = "[data-slot=" + kind + "]";
  const click = async (selector: string) => {
    await page.locator(selector).click({ timeout: 1200 });
    await settle(page);
  };
  if (kind === "number-roll" || kind === "motion-config") {
    const read = () => page.evaluate(name => name === "number-roll"
      ? document.querySelector("[data-slot=number-roll] .sr-only")?.textContent
      : document.querySelector<HTMLElement>("[style*=justify-content]")?.style.justifyContent, kind);
    const before = await read();
    fixture(before, "Expected a readable value or configured motion track");
    await click("#root button");
    const after = await read();
    assertCase(after && before !== after, "Action did not change the displayed value or position");
  } else if (kind === "route-transition") {
    // ReducedMotion's own flow has already navigated. Exercise a different destination.
    const next = await page.evaluate(() => document.querySelector("#root nav a:nth-child(2)[aria-current=page]")
      ? "#root nav a:first-child" : "#root nav a:nth-child(2)", undefined);
    const before = await page.evaluate(() => document.querySelector("[data-slot=route-transition]")?.textContent, undefined);
    await click(next);
    await page.waitForFunction("!document.documentElement.hasAttribute('data-pottery-route-transition')", null, { timeout: 2000 });
    const moved = await page.evaluate(({ old, next }) => {
      const panel = document.querySelector("[data-slot=route-transition]");
      return panel?.textContent !== old && panel?.contains(document.activeElement)
        && !!document.querySelector(next + "[aria-current=page]");
    }, { old: before, next });
    assertCase(moved, "Route content or focus did not follow navigation");
  } else if (kind === "motion-highlight") {
    await click(slot + " button:nth-of-type(3)");
    assertCase(await page.evaluate(() => !!document.querySelector("button[aria-pressed=true] [data-slot=motion-highlight-indicator]"),
      undefined), "Highlight is not on the pressed item");
  } else if (kind === "scroll-progress") {
    const progress = await page.evaluate(async () => {
      const area = document.querySelector<HTMLElement>("#root [role=region]");
      const bar = document.querySelector<HTMLElement>("[data-slot=scroll-progress]");
      if (!area || !bar || area.clientHeight >= area.scrollHeight || !bar.clientWidth) return;
      const values = [];
      for (const pct of [0.5, 1]) {
        area.scrollTop = (area.scrollHeight - area.clientHeight) * pct;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        values.push(bar.getBoundingClientRect().width / bar.clientWidth);
      }
      return values;
    }, undefined);
    fixture(progress, "No scroll timeline available");
    assertCase(Math.abs(progress[0] - 0.5) < 0.03 && Math.abs(progress[1] - 1) < 0.03, JSON.stringify(progress));
  } else if (["spotlight-card", "tilt-card", "edge-glint"].includes(kind)) {
    const point = await page.evaluate(sel => {
      const el = document.querySelector(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 4, y: r.y + r.height / 4 };
    }, slot);
    fixture(point, "Expected pointer fixture");
    if (condition.input !== "touch") {
      await page.mouse.move(point.x, point.y);
      await settle(page);
      const active = await page.evaluate(sel => document.querySelector(sel)?.matches("[data-lit],[data-tilting]"), slot);
      if (!reduced && kind !== "edge-glint") assertCase(active, "Pointer emphasis never started");
      await page.mouse.move(-1, -1);
      await settle(page);
      assertCase(await page.evaluate(sel => !document.querySelector(sel)?.matches("[data-lit],[data-tilting]"), slot),
        "Pointer emphasis remained after leaving");
    }
    if (kind !== "tilt-card") await tabTo(page, kind === "spotlight-card" ? slot + " button" : "a:has(" + slot + ")", 2);
  } else if (kind === "art-stage") {
    const trigger = "#root section > button[aria-pressed]";
    await tabTo(page, trigger, 4);
    const wasPressed = await page.evaluate(sel => document.querySelector(sel)?.getAttribute("aria-pressed"), trigger);
    await page.keyboard.press("Enter");
    await settle(page);
    const pressed = await page.evaluate(sel => document.querySelector(sel)?.getAttribute("aria-pressed"), trigger);
    assertCase(pressed && wasPressed !== pressed, "Stage control did not toggle");
    await page.keyboard.press("Enter");
    await settle(page);
  } else {
    const before = await page.evaluate(() => window.scrollY, undefined);
    if (kind === "scene-horizontal") {
      const count = await page.evaluate(() => {
        const links = [...document.querySelectorAll<HTMLElement>("#root a[href]")];
        links.forEach((el, i) => el.dataset.probeTab = String(i));
        return links.length;
      }, undefined);
      fixture(count > 1, "Expected multiple keyboard destinations in the scene");
      for (let i = 0; i < count; i++) {
        await page.keyboard.press("Tab");
        await settle(page);
        assertCase(await focused(page, '[data-probe-tab="' + i + '"]'), "Scene link not reachable at " + i);
      }
      await page.keyboard.press("Tab");
      assertCase(!await page.evaluate(() => !!document.activeElement?.closest("[data-slot=scroll-scene]"), undefined),
        "Focus could not leave the last scene item");
    }
    await page.mouse.move(80, 80);
    await page.mouse.wheel(0, 640);
    await settle(page);
    await page.keyboard.press("End");
    await page.waitForFunction("innerHeight + scrollY >= document.documentElement.scrollHeight - 2", null, { timeout: 2000 });
    const scrolled = await page.evaluate(() => window.scrollY, undefined);
    fixture(scrolled > before || reduced || kind === "split-text", "No scroll distance to inspect");
  }
  const state = await page.evaluate(({ reduced, kind }) => {
    const root = document.querySelector<HTMLElement>("#root");
    if (!root) return;
    const shown = (el: Element) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    };
    const visible = (selector: string) => [...root.querySelectorAll(selector)].filter(shown);
    const moving = root.getAnimations({ subtree: true }).filter(a => a.playState === "running" &&
      a.timeline === document.timeline && a.effect?.getTiming().iterations === Infinity).length;
    const text = root.innerText.trim().length;
    const actions = visible("button:not(:disabled), a[href]");
    const scenes = visible("[data-slot=scroll-scene]");
    const unpinned = scenes.every(el => el.getAttribute("data-layout") === "list");
    const sceneRecipe = kind.startsWith("scene-") || ["parallax-depth", "scroll-scene", "section-tone-shift"].includes(kind);
    const content = visible("p,h1,h2,h3,[data-slot=scene-step],[data-slot=scene-stage]");
    let specific = true;
    if (sceneRecipe) {
      specific = scenes.length > 0 && content.length > 0 && (!reduced || unpinned);
      const links = visible("a[href]");
      specific &&= links.length > 0 && links.every(el => !!el.textContent?.trim() || !!el.getAttribute("aria-label"));
      if (kind === "scene-shader") specific &&= visible("canvas,[data-slot=effect-poster]").length > 0;
      if (kind === "scene-text-scrub") {
        const spoken = root.querySelector("[data-slot=scene-stage] .sr-only");
        const words = [...(spoken?.nextElementSibling?.querySelectorAll("[data-slot=scene-layer]") ?? [])];
        specific &&= words.length > 0 && words.map(el => el.textContent).join("") === spoken?.textContent?.replace(/\s/g, "");
      }
      for (const scene of scenes) {
        const steps = scene.querySelectorAll("[data-slot=scene-step]");
        if (steps.length && scene.hasAttribute("data-step") && scene.getAttribute("data-layout") === "scene") {
          const active = scene.querySelector("[data-slot=scene-step][data-current]");
          specific &&= !!active && active.getAttribute("data-step-id") === scene.getAttribute("data-step");
        }
      }
    }
    if (kind === "split-text") {
      const parts = visible("[data-slot=split-text]");
      specific = parts.length > 0 && parts.every(part => {
        const spoken = part.querySelector(".sr-only")?.textContent?.replace(/\s/g, "");
        return !!spoken && spoken === part.querySelector("[aria-hidden=true]")?.textContent?.replace(/\s/g, "");
      });
    }
    if (kind === "scroll-reveal") specific = visible("[data-slot=scroll-reveal]").length > 0;
    if (kind === "art-stage") specific = visible("[data-slot=art-stage-picture], [data-slot=art-stage-fallback], canvas").length > 0;
    if (kind === "tilt-card") specific = visible("[data-slot=tilt-card] h3").length > 0;
    return { text, moving, actions: actions.length, content: content.length, scenes: scenes.length, unpinned, specific };
  }, { kind, reduced });
  fixture(state, "Missing recipe root");
  const actual = JSON.stringify(state);
  assertCase(state.specific && state.text > 0 && (!reduced || state.moving === 0), actual);
  return actual;
}

const probes: Record<string, Probe> = {
  "code-block.review-code": scroller,
  "table.review-structure": scroller,
  "scroll-area.review-overflow": scroller,
  "drag-drop.review-move": drag,
  "filter-bar.review-filters": retry,
  "message-scroller.review-scroll": messages,
  "overflow.review-excess": overflow,
  "page-shell.resize": navigation,
  "sidebar.review-navigation": navigation,
  "popover.review-anchor": panel,
  "sheet.review-edge": panel,
  "select.review-option": selectOption,
  "stepper.review-steps": steps,
  "textarea.review-multiline": multiline,
  "toolbar.review-controls": toolbar,
  "alert.review-notice": layout,
  "aspect-ratio.review-proportions": layout,
  "badge.review-label": layout,
  "box.review-insets": layout,
  "bubble.review-alignment": layout,
  "button.controls": layout,
  "center.review-alignment": layout,
  "chart.review-series": layout,
  "container.review-width": layout,
  "description-list.review-terms": layout,
  "direction.review-reading-order": layout,
  "flex.review-distribution": layout,
  "grid.review-tracks": layout,
  "item.review-parts": layout,
  "meter.review-measurement": layout,
  "section.review-spacing": layout,
  "simple-grid.review-columns": layout,
  "spacer.review-remaining-space": layout,
  "stack.wrapping": layout,
  "typography.review-text": layout,
  "wrap.review-lines": layout,
  "card.frame": cardFrame,
  "card.rows": cardRows,
  "card.action-owner": cardActions,
  "table.pending": pendingOrder,
  "table.columns": columns,
  "dialog.layout": dialog,
  "tabs.review-panels": tabs,
  "toast.review-notification": toast,
  "marquee.review-motion": marquee,
  "marquee.reduced": marquee,
};

/** Run only allowlisted checks on their bound examples after screenshot capture. */
export async function runCaseProbes(input: ProbeInput): Promise<CaseResult[]> {
  const results: CaseResult[] = [];
  for (const check of input.checks) {
    if (check.validator !== "case-probe" || !expectedLabels(check.caseId, check).includes(input.condition.label)) continue;
    let status: CaseResult["status"] = "unavailable";
    let actual = "No registered browser probe for " + check.caseId;
    try {
      if (results.length) await input.reset();
      if (recipes.has(check.caseId.split(".")[0]) && /\.(reduced|review-motion)$/.test(check.caseId)) {
        // Existing canvas idle and context-loss measurements must see the original viewport.
        const scroll = input.canvases?.length && input.condition.label === "baseline"
          ? await input.page.evaluate(() => ({ top: scrollY, left: scrollX }), undefined) : null;
        try {
          actual = await recipe(input, check.caseId);
        } finally {
          if (scroll) {
            await input.page.evaluate(pos => window.scrollTo({ ...pos, behavior: "instant" }), scroll);
            await settle(input.page);
          }
        }
        status = "passed";
      } else if (/(^|\/)effects\//.test(input.target) && /\.(reduced|review-layer)$/.test(check.caseId)) {
        const effect = await probeEffect({ ...input, caseId: check.caseId });
        actual = effect.actual;
        status = effect.ok ? "passed" : "failed";
      } else if (Object.hasOwn(probes, check.caseId)) {
        actual = await probes[check.caseId](input);
        status = "passed";
      }
    } catch (error) {
      if (error instanceof Mismatch) status = "failed";
      actual = String(error instanceof Error ? error.message : error).split("\n")[0].slice(0, 300);
    }
    results.push({ caseId: check.caseId, checkId: check.id, status, actual, at: new Date().toISOString() });
  }
  return results;
}
