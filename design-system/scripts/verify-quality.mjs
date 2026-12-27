// pnpm exec node design-system/scripts/verify-quality.mjs 4501
// Start pottery dev on the preceding port in a clean, fully installed Korean demo.
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";

const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 0 && port < 65536, "Pass the preview port");
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      locale: "ko-KR", reducedMotion: "reduce", hasTouch: true, viewport: { width: 360, height: 820 },
    });
    const failures = [];
    page.on("pageerror", error => failures.push(error.message));
    page.setDefaultTimeout(10000);
    const open = async (source, story = "Default") => {
      const id = "src/" + source + ".stories.tsx::" + story;
      const url = new URL(`http://127.0.0.1:${port}/__pottery/preview`);
      url.search = new URLSearchParams({ lang: "ko", story: id }).toString();
      await page.goto(url.href);
      await page.locator("#root > *").first().waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);
      assert.equal(await page.locator("[data-pottery-error]").count(), 0, id);
    };
    const button = page.locator("#root button").first();
    for (const scheme of ["light", "dark"]) {
      for (const variant of ["Primary", "Secondary", "Ghost", "Danger"]) {
        await open("components/ui/button", variant);
        await page.evaluate(mode => { document.documentElement.dataset.colorScheme = mode; }, scheme);
        await button.hover();
        // Let hover finish so its transition cannot be counted as a press.
        await page.waitForTimeout(250);
        const clip = await button.boundingBox();
        assert(clip);
        const hover = await page.screenshot({ clip });
        await page.mouse.down();
        await page.waitForTimeout(250);
        const press = await page.screenshot({ clip });
        await page.mouse.up();
        assert(!hover.equals(press), `${engine.name()} ${scheme} ${variant}: no reduced-motion press cue`);
      }
    }
    console.log(engine.name(), "8 press comparisons passed");
    await open("components/ui/button", "IconOnly");
    assert.equal(await page.getByRole("button").count(), 3);
    for (const item of await page.getByRole("button").all()) {
      assert(await item.getAttribute("aria-label"));
      const box = await item.boundingBox();
      assert(box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
    }
    assert.deepEqual(failures, []);
    console.log(engine.name(), { touch: "passed" });
  } finally {
    await browser.close();
  }
}
