// What a page's structure looks like as numbers. Pure: capture.mjs reads the page, run.mjs does the files.
// None of these says a page is good. They show where pages with different jobs come out alike.

/** A layout node: { tag, slot, kind, x, y, w, h, boxed, size, text, children }, in CSS pixels from the page's top left. */
const near = (a, b, by = 4) => Math.abs(a - b) <= by;
const area = (n) => Math.max(0, n.w) * Math.max(0, n.h);

/** Drops nodes nobody sees and wrappers that only repeat their one child's box, which say how code is nested, not how the page looks. */
export function prune(node) {
  const children = (node.children ?? []).filter((c) => area(c) > 0 || c.children?.length).map(prune).filter((c) => area(c) > 0);
  if (children.length === 1 && !node.boxed) {
    const [only] = children;
    if (near(only.x, node.x, 24) && near(only.w, node.w, 48) && near(only.h, node.h, 48)) return only;
  }
  return { ...node, children };
}

/** How children stand to each other, from where they are rather than from the classes that put them there. */
export function arrangement(children) {
  if (children.length < 2) return "one";
  const overlap = (a1, a2, b1, b2) => Math.min(a2, b2) - Math.max(a1, b1);
  let row = 0;
  let column = 0;
  let layered = 0;
  for (let i = 1; i < children.length; i++) {
    const a = children[i - 1];
    const b = children[i];
    const x = overlap(a.x, a.x + a.w, b.x, b.x + b.w) > 0.25 * Math.min(a.w, b.w);
    const y = overlap(a.y, a.y + a.h, b.y, b.y + b.h) > 0.25 * Math.min(a.h, b.h);
    if (x && y) layered++;
    else if (y) row++;
    else column++;
  }
  const most = Math.max(row, column, layered);
  if (most === layered) return "layers";
  if (row && column) return "grid";
  return most === row ? "row" : "column";
}

const bucket = (n) => (n > 6 ? "many" : n > 3 ? "4-6" : String(n));

function count(items) {
  const map = new Map();
  for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
  return map;
}

/** Shared part of two multisets, 0 to 1. Two empty ones share nothing. */
export function overlapOf(a, b) {
  const [left, right] = [count(a), count(b)];
  let shared = 0;
  let all = 0;
  for (const key of new Set([...left.keys(), ...right.keys()])) {
    shared += Math.min(left.get(key) ?? 0, right.get(key) ?? 0);
    all += Math.max(left.get(key) ?? 0, right.get(key) ?? 0);
  }
  return all ? shared / all : 0;
}

/** Parent and child names in the top levels: how alike two pages are as markup. */
export function domPairs(node, depth = 4) {
  if (!depth) return [];
  const name = (n) => n.slot ?? n.tag;
  return (node.children ?? []).flatMap((child, i) => [`${depth}:${name(node)}>${name(child)}@${Math.min(i, 3)}`, ...domPairs(child, depth - 1)]);
}

/** The same for how space is divided: each group's arrangement, how many parts and how much of its parent it takes. */
export function layoutPairs(node, parent = node, depth = 0) {
  const children = node.children ?? [];
  if (!children.length || depth > 5) return [];
  const share = Math.round((4 * area(node)) / Math.max(1, area(parent)));
  return [`${depth}:${arrangement(children)}:${bucket(children.length)}:${share}`, ...children.flatMap((child) => layoutPairs(child, node, depth + 1))];
}

export const leaves = (node) => (node.children?.length ? node.children.flatMap(leaves) : [node]);
const all = (node) => [node, ...(node.children ?? []).flatMap(all)];

/** The first screen as a grid of what each cell holds, so two screens can be compared as a person glancing at them would. */
export function raster(node, viewport, columns = 12, rows = 10) {
  const cells = Array.from({ length: columns * rows }, () => "empty");
  const [cw, ch] = [viewport.width / columns, viewport.height / rows];
  // Large things first, so a small control on a picture still shows.
  for (const leaf of leaves(node).filter((n) => n.kind !== "group").sort((a, b) => area(b) - area(a))) {
    for (let row = Math.max(0, Math.floor(leaf.y / ch)); row < rows && row * ch < leaf.y + leaf.h; row++) {
      for (let column = Math.max(0, Math.floor(leaf.x / cw)); column < columns && column * cw < leaf.x + leaf.w; column++) cells[row * columns + column] = leaf.kind;
    }
  }
  return cells;
}

/** Cells holding the same kind of thing, out of the cells either page uses. */
export function rasterSimilarity(a, b) {
  let used = 0;
  let same = 0;
  a.forEach((cell, i) => {
    if (cell === "empty" && b[i] === "empty") return;
    used++;
    if (cell === b[i]) same++;
  });
  return used ? same / used : 0;
}

const zone = (n, viewport) => {
  const third = (v, size) => Math.min(2, Math.max(0, Math.floor((3 * v) / size)));
  return `${["top", "middle", "bottom"][third(n.y + n.h / 2, viewport.height)]}-${["left", "center", "right"][third(n.x + n.w / 2, viewport.width)]}`;
};

/** The bands a page is read in: the first level, from the top, where several parts follow each other down the page. */
export function sections(node) {
  let at = node;
  while (at.children?.length) {
    if (at.children.length > 1 && arrangement(at.children) === "column") {
      return at.children.map((c) => ({ y: c.y / node.h, h: c.h / node.h, parts: arrangement(c.children ?? []) }));
    }
    const main = at.children.reduce((a, b) => (area(b) > area(a) ? b : a));
    if (area(main) < 0.4 * area(at)) break;
    at = main;
  }
  return [{ y: 0, h: 1, parts: arrangement(node.children ?? []) }];
}

/** Boxed siblings of about one size, three or more: a card grid, whatever the component is called. */
function repeatedBoxes(tree) {
  return all(tree).reduce((n, node) => {
    const boxes = (node.children ?? []).filter((c) => c.boxed && c.children?.length);
    const same = boxes.filter((c) => near(c.w, boxes[0].w, 8) && near(c.h, boxes[0].h, 48));
    return n + (same.length >= 3 ? same.length : 0);
  }, 0);
}

/** One page in one window. */
export function describe(captured) {
  const tree = prune(captured.tree);
  const { viewport } = captured;
  const nodes = all(tree);
  const page = Math.max(1, area(tree));
  const title = nodes.find((n) => n.tag === "h1") ?? nodes.filter((n) => n.kind === "text" && n.y < viewport.height).sort((a, b) => b.size - a.size)[0];
  const actions = nodes.filter((n) => n.action && n.y < viewport.height);
  // The button that stands out most from what is behind it; a page of quiet links has none.
  const action = actions.filter((n) => n.filled > 0.2).sort((a, b) => b.filled - a.filled || area(b) - area(a))[0];
  // Boxes inside boxes count once, for the outer one.
  const outer = (n) => (n.boxed && n !== tree ? [n] : (n.children ?? []).flatMap(outer));
  const boxedShare = Math.min(1, outer(tree).reduce((sum, n) => sum + area(n), 0) / page);
  const texts = nodes.filter((n) => n !== title && n.kind === "text" && n.size);
  const body = texts.map((n) => n.size).sort((a, b) => a - b)[Math.floor(texts.length / 2)] ?? 16;
  const top = (n) => n && n.y + n.h / 2 < 0.25 * viewport.height;
  const cards = repeatedBoxes(tree);
  return {
    height: tree.h / viewport.height,
    dom: domPairs(tree),
    layout: layoutPairs(tree),
    raster: raster(tree, viewport),
    title: title && { zone: zone(title, viewport), width: title.w / viewport.width, scale: title.size / body },
    action: action && { zone: zone(action, viewport) },
    sections: sections(tree),
    boxedShare,
    cards,
    // The frame this benchmark was made to look for: title at the top left, action at the top right, cards or a table below.
    usualFrame: Boolean(title && action && top(title) && top(action) && title.x + title.w / 2 < viewport.width / 2 && action.x + action.w / 2 > (2 * viewport.width) / 3 && (cards || nodes.some((n) => n.tag === "table"))),
  };
}

export const similarity = (a, b) => ({ dom: overlapOf(a.dom, b.dom), layout: overlapOf(a.layout, b.layout), firstScreen: rasterSimilarity(a.raster, b.raster) });

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : undefined);

/** Share of the most common value, and how the values spread. */
export function concentration(values) {
  const counts = [...count(values)].sort((a, b) => b[1] - a[1]);
  return { top: counts[0]?.[0], share: values.length ? counts[0][1] / values.length : undefined, counts: Object.fromEntries(counts) };
}

/**
 * One condition's pages together. `runs` are { scenario, run, page, source, check, verify, stops, ok }: a failed run has
 * ok false and no page, and stays in the success rate. `across` compares pages with different jobs, `repeat` the same
 * job built again. Pages follow their job when across is clearly lower than repeat; across alone means little.
 */
export function summarizeCondition(runs) {
  const built = runs.filter((r) => r.page);
  const pairs = built.flatMap((a, i) => built.slice(i + 1).map((b) => ({ a, b, ...similarity(a.page, b.page) })));
  const across = pairs.filter((p) => p.a.scenario !== p.b.scenario);
  const repeat = pairs.filter((p) => p.a.scenario === p.b.scenario);
  const averages = (list) => list.length ? { dom: mean(list.map((p) => p.dom)), layout: mean(list.map((p) => p.layout)), firstScreen: mean(list.map((p) => p.firstScreen)) } : undefined;
  const total = (p) => p.dom + p.layout + p.firstScreen;
  const rate = (list, test) => (list.length ? list.filter(test).length / list.length : undefined);
  const checked = runs.filter((r) => r.check);
  const verified = runs.filter((r) => r.verify);
  return {
    runs: runs.length,
    built: rate(runs, (r) => r.ok),
    stops: mean(runs.map((r) => r.stops ?? 0)),
    pageShell: rate(built, (r) => r.source?.pageShell),
    template: rate(built, (r) => r.source?.templates.length),
    templates: concentration(built.flatMap((r) => r.source?.templates ?? [])),
    usualFrame: rate(built, (r) => r.page.usualFrame),
    boxedShare: mean(built.map((r) => r.page.boxedShare)),
    cards: mean(built.map((r) => r.page.cards)),
    across: averages(across),
    repeat: averages(repeat),
    closest: across.sort((a, b) => total(b) - total(a)).slice(0, 3).map(({ a, b, dom, layout, firstScreen }) => ({ pages: [a.scenario, b.scenario], dom, layout, firstScreen })),
    titles: concentration(built.map((r) => r.page.title?.zone ?? "none")),
    actions: concentration(built.map((r) => r.page.action?.zone ?? "none")),
    sectionCount: mean(built.map((r) => r.page.sections.length)),
    firstSection: mean(built.map((r) => r.page.sections[0].h * r.page.height)),
    driftErrors: mean(checked.map((r) => r.check.errors)),
    driftWarnings: mean(checked.map((r) => r.check.warnings)),
    verifyFailed: rate(verified, (r) => r.verify.failed),
  };
}

const percent = (n) => (n === undefined ? "–" : `${Math.round(100 * n)}%`);
const number = (n) => (n === undefined ? "–" : n.toFixed(n < 10 ? 1 : 0));
const triple = (s) => (s ? `${percent(s.dom)} / ${percent(s.layout)} / ${percent(s.firstScreen)}` : "–");

/** The conditions side by side. */
export function table(byCondition) {
  const names = Object.keys(byCondition);
  const row = (label, read) => `| ${label} | ${names.map((n) => read(byCondition[n])).join(" | ")} |`;
  return [
    `| | ${names.join(" | ")} |`,
    `| --- | ${names.map(() => "---").join(" | ")} |`,
    row("Runs", (s) => s.runs),
    row("Page built", (s) => percent(s.built)),
    row("Stops for an answer, per run", (s) => number(s.stops)),
    row("Uses PageShell", (s) => percent(s.pageShell)),
    row("Uses a template", (s) => percent(s.template)),
    row("Most used template, share", (s) => (s.templates.top ? `${s.templates.top}, ${percent(s.templates.share)}` : "–")),
    row("Title top left, action top right, cards or a table", (s) => percent(s.usualFrame)),
    row("Page area in boxes", (s) => percent(s.boxedShare)),
    row("Equal cards, per page", (s) => number(s.cards)),
    row("Alike, different jobs (markup / layout / first screen)", (s) => triple(s.across)),
    row("Alike, same job again", (s) => triple(s.repeat)),
    row("Closest two pages", (s) => (s.closest[0] ? `${s.closest[0].pages.join(" and ")}: ${triple(s.closest[0])}` : "–")),
    row("Most common title place", (s) => (s.titles.top ? `${s.titles.top}, ${percent(s.titles.share)}` : "–")),
    row("Most common action place", (s) => (s.actions.top ? `${s.actions.top}, ${percent(s.actions.share)}` : "–")),
    row("Sections, per page", (s) => number(s.sectionCount)),
    row("First section, in screens", (s) => number(s.firstSection)),
    row("Drift errors / warnings, per run", (s) => `${number(s.driftErrors)} / ${number(s.driftWarnings)}`),
    row("Verify failed", (s) => percent(s.verifyFailed)),
  ].join("\n");
}

/** What a run used, from its own source files: { path: text } without installed components, and pottery.lock. */
export function sourceUse(files, lock = {}) {
  const own = Object.entries(files);
  const imports = own.flatMap(([, text]) => [...text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["'][^"']*\/ui\/[^"']+["']/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(/\s+as\s+/)).filter(([name]) => name).map(([name, local = name]) => ({ name, used: new RegExp(`<${local}\\b`).test(text) }))));
  const used = [...new Set(imports.filter((i) => i.used).map((i) => i.name))];
  return { pageShell: used.some((name) => /^PageShell/.test(name)), templates: Object.entries(lock.components ?? {}).filter(([, entry]) => entry.kind === "template").map(([name]) => name).sort(), components: used.sort() };
}
