import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { StoryEntry } from "./preview.js";
import { classifyFindings, changedScope, coverageFor, evidenceNames, DEFAULT_MATRIX, describeStep, effectTargets, pool, type FlowStep, loadMatrix, planConditions, type PwLocator, runFlow, selectTargets, validKeyboardFlow } from "./verify.js";

// The browser test that renders a story is in verify.slow.test.ts.
const repo = resolve(import.meta.dirname, "../../..");

/** A page with a few named elements; acting on any other name fails the way Playwright's timeout does. */
function fakePage(present: Record<string, { tag?: string }>) {
  const calls: string[] = [];
  const locator = (key: string): PwLocator => {
    const act = (what: string) => async () => {
      if (!(key in present)) throw new Error(`locator.${what}: Timeout 5000ms exceeded.\nCall log: …`);
      calls.push(`${what} ${key}`);
    };
    return {
      isVisible: async () => key in present,
      click: act("click"),
      tap: act("tap"),
      fill: async (value: string) => (await act("fill")(), calls.push(`  = ${value}`) && undefined),
      selectOption: async (value: string) => (await act("selectOption")(), calls.push(`  = ${value}`)),
      waitFor: act("waitFor"),
      evaluate: async <T>(fn: (el: Element) => T) => {
        if (!(key in present)) throw new Error(`locator.evaluate: Timeout 5000ms exceeded.\nCall log: …`);
        return fn({ tagName: present[key]?.tag ?? "BUTTON", scrollIntoView: () => calls.push(`into view ${key}`), getBoundingClientRect: () => ({ left: 100, top: 200, width: 300, height: 80 }) } as unknown as Element);
      },
    };
  };
  const name = (n: string | RegExp) => (typeof n === "string" ? n : `/${n.source}/`);
  return {
    calls,
    page: {
      getByRole: (role: string, { name: n }: { name: string | RegExp }) => locator(`${role}:${name(n)}`),
      getByLabel: (label: string | RegExp) => locator(`label:${name(label)}`),
      keyboard: { press: async (key: string) => void calls.push(`press ${key}`) },
      mouse: { move: async (x: number, y: number, options?: { steps?: number }) => void calls.push(`move ${x},${y}${options?.steps ? ` in ${options.steps}` : ""}`), wheel: async () => undefined },
      // The viewport's size for a pointer step; the frames it then waits for.
      evaluate: async (fn: () => unknown) => (String(fn).includes("innerWidth") ? [1280, 900] : undefined),
    },
  };
}

describe("coverage of an affected project", () => {
  const config = {
    root: join(repo, "tests/consumer"),
    components: { dir: "src/components/ui", alias: "@/components/ui", registry: "", primitives: "base-ui" as const },
    styles: { global: "src/styles/global.css" },
    preview: { setup: "src/providers.tsx", pages: [] },
  };
  const entries = ["pages/probe", "components/ui/table", "components/ui/badge"].map(path => {
    const file = `src/${path}.stories.tsx`;
    return { id: `${file}::Default`, file, title: path, name: "Default" };
  });

  it("keeps transitive consumers and skips unrelated flat-folder neighbours and distinguishes unrelated changes", () => {
    const result = changedScope(config, entries, ["src/components/ui/table.tsx"]);
    expect(result).toEqual({ selected: entries.slice(0, 2), review: [], shared: false });
    expect(changedScope(config, entries, ["src/components/ui/table.stories.tsx"]).selected).toEqual([entries[1]]);
    expect(changedScope(config, entries, ["src/components/ui/layout-helper.ts"]).selected).toEqual(entries.slice(1));
    expect(changedScope(config, entries, ["src/lib/other.ts"])).toEqual({ selected: [], review: [], shared: false });
    const gallery = { ...entries[0], file: "src/pages/gallery.stories.tsx" };
    expect(changedScope(config, [gallery], ["src/lib/other.ts"])).toEqual({
      selected: [gallery], review: [{ file: gallery.file, reason: "dynamic" }], shared: false,
    });
    for (const file of ["src/providers.tsx", "src/tokens/colors.json", ".env.local", "src/tokens.css", "pottery.config.ts", "pnpm-lock.yaml"]) {
      expect(changedScope(config, entries, [file])).toEqual({ selected: entries, review: [], shared: true });
    }
  });

  it("never overwrites evidence for different ids with the same file-safe name", () => {
    const long = "shared/".repeat(26);
    const keys = ["첫 장", "둘째 장", long + "A", long + "B", "a/sp", "A_SP", "a-sp", "a_sp.1", ".", "..", "nul.png", "aux"];
    const names = evidenceNames(keys);
    expect(names).toEqual(evidenceNames([...keys].reverse()));
    const paths = Array.from(names.values(), value => value.toLowerCase());
    expect(new Set(paths).size).toBe(keys.length);
    for (const path of paths) expect(path).not.toMatch(/^(?:[.]+|aux|nul.png)$|[/\\]|[.]$/);
  });

  it("counts unique targets, absent tags, untested targets and missing engines separately", () => {
    const { conditions } = planConditions(DEFAULT_MATRIX, "full");
    const key = conditions.find(c => c.only === "keyboard-flow")!;
    const firefox = conditions.find(c => c.label === "engine:firefox")!;
    const target = entries[0].id;
    const run = { target, file: entries[0].file, condition: key.label, screenshot: "", findings: [] };
    expect(coverageFor(entries, entries.slice(0, 2), [key, firefox], [run, run], new Map([[target, ["keyboard-flow"]], [entries[1].id, []]]), ["chromium"])).toEqual({
      available: 3, selected: 2, outsideSelection: 1, review: [], shared: false, untested: [entries[1].id],
      conditions: [
        { label: key.label, tag: key.only, eligible: 1, executed: 1, withoutTag: 1, missing: 0, unavailable: false },
        { label: firefox.label, eligible: 2, executed: 0, withoutTag: 0, missing: 2, unavailable: true },
      ],
    });
  });
});

describe("runFlow", () => {
  it("plays each step in order, tapping under touch input", async () => {
    const { page, calls } = fakePage({ "button:Refund": {}, "label:Amount": {}, "label:Reason": {}, "option:/Damaged/": {}, "alertdialog:Refund 15,000원?": {} });
    const steps: FlowStep[] = [
      { click: { role: "button", name: "Refund" } },
      { fill: { label: "Amount", value: "15000" } },
      { select: { label: "Reason", option: { regex: "Damaged", flags: "" } } },
      { press: "Enter" },
      { waitFor: { role: "alertdialog", name: "Refund 15,000원?" } },
    ];
    expect(await runFlow(page, steps, true)).toBeNull();
    expect(calls).toEqual(["tap button:Refund", "fill label:Amount", "  = 15000", "tap label:Reason", "tap option:/Damaged/", "press Enter", "waitFor alertdialog:Refund 15,000원?"]);
  });

  it("opens the named disclosure on compact layouts and still fails a missing target", async () => {
    const flow = [{ click: { role: "button", name: "Sort", reveal: { role: "button", name: "All columns" } } }];
    const wide = fakePage({ "button:Sort": {} });
    expect(await runFlow(wide.page, flow, false)).toBeNull();
    expect(wide.calls).toEqual(["click button:Sort"]);
    const narrow = fakePage({ "button:All columns": {} });
    expect(await runFlow(narrow.page, flow, true)).toMatchObject({ severity: "error", message: expect.stringContaining("Sort") });
    expect(narrow.calls).toEqual(["tap button:All columns"]);
  });

  it("chooses a native select's option directly", async () => {
    const { page, calls } = fakePage({ "label:Status": { tag: "SELECT" } });
    expect(await runFlow(page, [{ select: { label: "Status", option: "Paid" } }], false)).toBeNull();
    expect(calls).toEqual(["selectOption label:Status", "  = Paid"]);
  });

  it("stops at the first step it cannot do and says which, by role and name", async () => {
    const { page, calls } = fakePage({ "button:More": {} });
    const finding = await runFlow(page, [{ click: { role: "button", name: "More" } }, { click: { role: "menuitem", name: "환불" } }, { press: "Enter" }], false);
    expect(finding).toEqual({ kind: "flow", severity: "error", message: "step 2 (click menuitem “환불”): Timeout 5000ms exceeded." });
    expect(calls).toEqual(["click button:More"]);
  });
});

describe("a flow's pointer step", () => {
  it("moves the mouse through each point to the last, a point of the viewport or of an element", async () => {
    const { page, calls } = fakePage({ "article:Pro plan": {} });
    const steps: FlowStep[] = [
      { pointer: { to: { x: 0.5, y: 0.25 } } },
      { pointer: { to: { role: "article", name: "Pro plan", at: [0.9, 0.5] }, via: [{ role: "article", name: "Pro plan", at: [0.1, 0.5] }], steps: 4 } },
      { pointer: "leave" },
    ];
    expect(await runFlow(page as never, steps, false)).toBeNull();
    expect(calls).toEqual(["move 640,225 in 8", "into view article:Pro plan", "move 130,240 in 4", "into view article:Pro plan", "move 370,240 in 4", "move -1,-1"]);
  });

  it("is skipped under touch input, and stops the flow when its element is not there", async () => {
    const { page, calls } = fakePage({});
    const step: FlowStep = { pointer: { to: { role: "article", name: "Pro plan" } } };
    expect(await runFlow(page as never, [step, { press: "Tab" }], true)).toBeNull();
    expect(calls).toEqual(["press Tab"]);
    expect(await runFlow(page as never, [step], false)).toEqual({ kind: "flow", severity: "error", message: "step 1 (pointer to article “Pro plan”): Timeout 5000ms exceeded." });
  });
});

describe("describeStep", () => {
  it("names a pointer step's target and the points on the way", () => {
    expect(describeStep({ pointer: "leave" })).toBe("pointer leave");
    expect(describeStep({ pointer: { to: { x: 0.5, y: 0.25 } } })).toBe("pointer to 50%, 25%");
    expect(describeStep({ pointer: { to: { role: "article", name: "Pro plan", at: [0.9, 0.5] }, via: [{ x: 0, y: 0 }] } })).toBe("pointer to article “Pro plan” at 90%, 50% via 0%, 0%");
  });

  it("names a scroll step's target, scroller and input", () => {
    expect(describeStep({ scroll: { to: "bottom" } })).toBe("scroll to bottom");
    expect(describeStep({ scroll: { to: { progress: 0.5 }, by: "jump" } })).toBe("scroll to 50%");
    expect(describeStep({ scroll: { to: { y: 1200 }, by: "keyboard" } })).toBe("scroll to y 1200 (keyboard)");
    expect(describeStep({ scroll: { to: { role: "heading", name: "가격" }, by: "wheel", within: { role: "dialog", name: "Plans" } } })).toBe("scroll to heading “가격” in dialog “Plans” (wheel)");
  });
});

describe("planConditions", () => {
  it("requires a keyboard action followed by a focus check, without mixed click steps", () => {
    const target = { role: "button", name: "Save" };
    const focus = { expectFocus: target };
    expect(validKeyboardFlow([{ press: "Tab" }, focus])).toBe(true);
    expect(validKeyboardFlow([focus, { press: "Tab" }])).toBe(false);
    expect(validKeyboardFlow([{ press: "Tab", click: target }, focus])).toBe(false);
    expect(validKeyboardFlow([{ click: target }, { press: "Tab" }, focus])).toBe(false);
    expect(validKeyboardFlow(null)).toBe(false);
  });
  it("runs the baseline, one axis at a time, Korean and reduced motion, and names what it cannot run", async () => {
    const matrix = await loadMatrix(join(repo, "design-system"));
    const { conditions, notChecked } = planConditions(matrix, "pr");
    expect(conditions.map((c) => c.label)).toEqual([
      "baseline",
      "viewport:360 input:touch",
      "viewport:768 input:touch",
      "colorScheme:dark",
      "contrast:high",
      "density:compact",
      "input:keyboard",
      "network:slow",
      "gpu:none",
      "cpu:slow",
      "motion:attr",
      "browserZoom:2", "viewport:320",
      "lang:ko",
      "lang:pseudo",
      "motion:reduce",
      "deviceScale:2",
      "lang:page",
    ]);
    expect(conditions[0]).toMatchObject({ viewport: 1280, input: "mouse", colorScheme: "light", lang: "en", motion: "full", engine: "chromium", gpu: "auto", cpu: "normal", deviceScale: 1 });
    expect(conditions[0].only).toBeUndefined();
    // Immersive stories also run without a GPU, on a slow CPU, with reduced motion set by an attribute and on a 2× screen.
    expect(conditions.filter((c) => c.only).map((c) => [c.label, c.only])).toEqual([
      ["density:compact", "density-aware"], ["input:keyboard", "keyboard-flow"],
      ["network:slow", "data-loading"],
      ["gpu:none", "immersive"], ["cpu:slow", "immersive"], ["motion:attr", "immersive"],
      ["deviceScale:2", "immersive"],
      ["lang:page", "page"],
    ]);
    expect(conditions.find((c) => c.label === "motion:attr")).toMatchObject({ motion: "attr", gpu: "auto", viewport: 1280 });
    // One axis changes; the rest stay at the baseline.
    expect(conditions.find((c) => c.label === "lang:ko")).toMatchObject({ viewport: 1280, colorScheme: "light", lang: "ko" });
    expect(notChecked).toEqual([]);
    expect(planConditions({ ...matrix, oneAxis: [{ network: "offline" }] }, "pr").notChecked).toEqual(["network:offline"]);
  });

  it("limits the combined Korean touch and text zoom check to reflow stories", () => {
    for (const set of ["pr", "full"] as const) {
      const { conditions } = planConditions(DEFAULT_MATRIX, set, false, ["viewport:360 input:touch textScale:2 lang:ko"]);
      expect(conditions.filter(c => c.only === "reflow")).toEqual([
        expect.objectContaining({ viewport: 360, input: "touch", textScale: 2, lang: "ko" }),
      ]);
      if (set === "pr") expect(conditions.filter(c => !c.only)).toHaveLength(10);
    }
  });

  it("can exercise layout on untagged targets without fabricating keyboard, motion or network coverage", async () => {
    const matrix = await loadMatrix(join(repo, "design-system"));
    for (const set of ["pr", "full"] as const) {
      const base = planConditions(matrix, set);
      expect(base.conditions.every(c => c.textScale === 1)).toBe(true);
      const normal = planConditions(matrix, set, false, planConditions(matrix, set, true).conditions.map(c => c.label));
      const stress = planConditions(matrix, set, true);
      expect(stress.conditions.map(c => c.label)).toEqual(normal.conditions.map(c => c.label));
      const byTag = (tag: string) => stress.conditions.filter((_, i) => normal.conditions[i].only === tag);
      for (const tag of ["narrow", "short", "reflow", "density-aware"]) {
        expect(byTag(tag).length).toBeGreaterThan(0);
        expect(byTag(tag).every(c => c.only === undefined)).toBe(true);
      }
      for (const tag of ["keyboard-flow", "data-loading", "immersive"]) {
        expect(byTag(tag).length).toBeGreaterThan(0);
        expect(byTag(tag).every(c => c.only === tag)).toBe(true);
      }
    }
  });

  it("covers the same devices, labels and tags after installing the package without devices.ts", async () => {
    const matrix = await loadMatrix(join(repo, "design-system"));
    for (const set of ["pr", "full"] as const) for (const stress of [false, true]) {
      const source = planConditions(matrix, set, stress);
      const packed = planConditions(DEFAULT_MATRIX, set, stress);
      expect(packed.notChecked).toEqual(source.notChecked);
      expect(packed.conditions.toSorted((a, b) => a.label.localeCompare(b.label)))
        .toEqual(source.conditions.toSorted((a, b) => a.label.localeCompare(b.label)));
    }
  });

  it("adds overlaps and the other engines' baselines for the full set", () => {
    const { conditions } = planConditions(DEFAULT_MATRIX, "full", true);
    const labels = conditions.map((c) => c.label);
    expect(labels).toContain("viewport:360 input:touch textScale:2");
    expect(labels).toContain("colorScheme:dark contrast:high");
    expect(conditions.filter(c => c.height === 280).map(c => [c.engine, c.height])).toEqual([
      ["chromium", 280], ["webkit", 280], ["firefox", 280],
    ]);
    expect(conditions.find((c) => c.label === "engine:webkit")).toMatchObject({ engine: "webkit", viewport: 1280 });
    expect(labels.filter((l) => l.startsWith("engine:"))).toEqual(["engine:webkit", "engine:firefox"]);
    for (const lang of ["en", "ko"]) {
      const keys = conditions.filter(c => c.input === "keyboard" && c.lang === lang);
      expect(keys.map(c => c.engine)).toEqual(["chromium", "webkit", "firefox"]);
      expect(keys.every(c => c.only === "keyboard-flow")).toBe(true);
    }
    expect(labels).toContain("input:keyboard lang:ko engine:firefox");
  });

  it("keeps tag-specific keyboard overlaps distinct from the general keyboard flow", () => {
    const matrix = { ...DEFAULT_MATRIX, overlaps: [{ input: "keyboard", lang: "ko", only: "short" }] };
    for (const stress of [false, true]) {
      const keys = planConditions(matrix, "full", stress).conditions
        .filter(c => c.engine === "chromium" && c.lang === "ko" && c.input === "keyboard");
      expect(keys.map(c => c.only)).toEqual(["short", "keyboard-flow"]);
      expect(new Set(keys.map(c => c.label)).size).toBe(2);
    }
  });

  it("respects the project's keyboard language and engines without duplicating overlaps or adding PR runs", () => {
    const baseline = { ...DEFAULT_MATRIX.baseline, lang: "ko" };
    const matrix = {
      ...DEFAULT_MATRIX, baseline, sets: { full: { engines: ["chromium", "webkit"], scope: "all" } },
      overlaps: [{ lang: "en", input: "keyboard" }],
    };
    const keys = (set: "pr" | "full") => planConditions(matrix, set, true).conditions
      .filter(c => c.input === "keyboard").map(c => c.engine + "/" + c.lang).sort();
    expect(keys("pr")).toEqual(["chromium/ko"]);
    expect(keys("full")).toEqual(["chromium/en", "chromium/ko", "webkit/en", "webkit/ko"]);
    const none = planConditions({ baseline, oneAxis: [] }, "full", true);
    expect(none.conditions.some(c => c.input === "keyboard")).toBe(false);
  });
});

it("keeps stress findings visible without hiding broken renders or changing ordinary failures", () => {
  const overflow = { kind: "overflow", severity: "error", message: "too wide" } as const;
  const broken = { kind: "render", severity: "error", message: "no page" } as const;
  const thrown = { ...broken, kind: "exception" } as const;
  expect(classifyFindings({ textScale: 2 }, [overflow, broken, thrown])).toEqual({ observations: [overflow], findings: [broken, thrown] });
  expect(classifyFindings({ textScale: 1 }, [overflow])).toEqual({ findings: [overflow] });
});

describe("pool", () => {
  it("queues a newly discovered failing condition before unrelated checks", async () => {
    const seen: string[] = [];
    await pool(["baseline", "later"], 1, async (name, queue) => {
      seen.push(name);
      if (name === "baseline") queue("failed keyboard", true);
    });
    expect(seen).toEqual(["baseline", "failed keyboard", "later"]);
  });
  it("runs jobs a few at a time, takes jobs queued while it runs, and keeps the queue's order", async () => {
    let active = 0;
    let most = 0;
    const results = await pool(["a", "b", "c"], 2, async (item, queue) => {
      most = Math.max(most, ++active);
      await new Promise((r) => setTimeout(r, item === "a" ? 20 : 5));
      if (item === "a") queue("a+");
      if (item === "a+") queue("a++");
      active--;
      return item.toUpperCase();
    });
    expect(results).toEqual(["A", "B", "C", "A+", "A++"]);
    expect(most).toBe(2);
  });
});

describe("selectTargets", () => {
  const entry = (file: string, name: string): StoryEntry => ({ id: `${file}::${name}`, file, title: file, name });
  const entries = [
    entry("src/components/ui/button.stories.tsx", "Primary"),
    entry("src/components/ui/button.stories.tsx", "Danger"),
    entry("src/components/ui/table.stories.tsx", "Default"),
    { id: "page:src/pages/orders.tsx::default", file: "src/pages/orders.tsx", title: "Pages/orders", name: "default" },
    entry("src/pages/widgets/chart.stories.tsx", "Default"),
  ];

  it("takes everything when nothing is named", () => {
    expect(selectTargets(entries, {})).toHaveLength(5);
  });

  it("takes an id, a file or a folder", () => {
    const ids = (targets: string[]) => selectTargets(entries, { targets }).map((e) => e.id);
    expect(ids(["src/components/ui/button.stories.tsx::Danger"])).toEqual(["src/components/ui/button.stories.tsx::Danger"]);
    expect(ids(["src/components/ui/button.stories.tsx"])).toHaveLength(2);
    expect(ids(["src/pages/"])).toEqual(["page:src/pages/orders.tsx::default", "src/pages/widgets/chart.stories.tsx::Default"]);
  });

  it("takes targets whose file changed or that sit next to a changed file", () => {
    const ids = (changed: string[]) => selectTargets(entries, { changed }).map((e) => e.id);
    expect(ids(["src/components/ui/table.tsx"])).toEqual(["src/components/ui/button.stories.tsx::Primary", "src/components/ui/button.stories.tsx::Danger", "src/components/ui/table.stories.tsx::Default"]);
    expect(ids(["src/pages/orders.tsx"])).toEqual(["page:src/pages/orders.tsx::default"]);
    expect(ids(["README.md"])).toEqual([]);
  });
});

describe("effectTargets", () => {
  const story = (file: string, name = "Default"): StoryEntry => ({ id: `${file}::${name}`, file, title: "x", name });
  const entries = [
    story("src/components/ui/effects/ink-bloom.stories.tsx"),
    story("src/components/ui/effects/ink-bloom.stories.tsx", "ReducedMotion"),
    story("src/components/ui/effects/bloom.stories.tsx"),
    story("effects/grain/grain.stories.tsx"),
    // A component and a recipe that share an effect's name are not its stories.
    story("src/components/ui/ink-bloom.stories.tsx"),
    story("src/recipes/grain/grain.stories.tsx"),
  ];

  it("takes an effect's own stories file under an effects folder, by its file name or its layer's name", () => {
    expect(effectTargets(entries, "ink-bloom").map((e) => e.id)).toEqual(["src/components/ui/effects/ink-bloom.stories.tsx::Default", "src/components/ui/effects/ink-bloom.stories.tsx::ReducedMotion"]);
    expect(effectTargets(entries, "InkBloom")).toEqual(effectTargets(entries, "ink-bloom"));
    expect(effectTargets(entries, "bloom").map((e) => e.file)).toEqual(["src/components/ui/effects/bloom.stories.tsx"]);
    expect(effectTargets(entries, "grain").map((e) => e.file)).toEqual(["effects/grain/grain.stories.tsx"]);
    expect(effectTargets(entries, "glow")).toEqual([]);
  });
});
