// pnpm exec node design-system/scripts/verify-quality.mjs 4501
// Start pottery dev on the preceding port in a clean, fully installed Korean template demo.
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
    await open("pages/list-page");
    const input = page.getByRole("searchbox", { name: "주문 검색" });
    const entry = await input.evaluate(el => [el.offsetHeight, parseFloat(getComputedStyle(el).fontSize)]);
    assert(entry[0] >= 44 && entry[1] >= 16, JSON.stringify(entry));
    for (const record of ["list-page", "queue-page", "billing-page"]) {
      await open("pages/" + record);
      for (const percent of [100, 200]) {
        await page.evaluate(value => { document.documentElement.style.fontSize = value + "%"; }, percent);
        await page.waitForTimeout(180);
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        assert(width <= 360, `${record} at ${percent}% grew to ${width}px`);
        assert.equal(await page.locator("table:visible").count(), 0, record);
      }
    }
    await open("pages/members-page");
    const invite = page.getByRole("button", { name: "구성원 초대", exact: true });
    await invite.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    const select = dialog.getByRole("combobox", { name: "역할" });
    await select.focus();
    await page.keyboard.press("Enter");
    const option = page.getByRole("option").first();
    await option.waitFor();
    await option.click({ trial: true });
    await page.keyboard.press("Escape");
    await option.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.getAttribute("role") === "combobox");
    assert(await select.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.innerText === "구성원 초대");
    assert(await invite.evaluate(el => el === document.activeElement));
    assert.deepEqual(failures, []);
    console.log(engine.name(), { entry, touch: "passed", nestedFocus: "passed" });
  } finally {
    await browser.close();
  }
}
