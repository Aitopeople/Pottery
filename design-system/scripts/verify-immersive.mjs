// pnpm exec node design-system/scripts/verify-immersive.mjs <pottery-dev-port> filters|editor|mobile|fallback|idle|pointer|scenes|links|scroll|glint|keys|masks|reflow|bounds|travel
// Run only the profiles affected by a change. Requires a built dashboard and a Korean consumer with those examples.
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { NO_GPU, posterTextFindings } from "../../packages/dashboard/dist/server/immersive.js";
import { runFlow, validKeyboardFlow } from "../../packages/dashboard/dist/server/verify.js";
import { decodePng } from "../../packages/dashboard/dist/server/png.js";

const [, , port, ...profiles] = process.argv;
assert(Number.isInteger(Number(port)) && port > 0 && port < 65535 && profiles.length, "Pass a dashboard port and affected profiles");
const home = "http://127.0.0.1:" + Number(port);
const preview = "http://127.0.0.1:" + (Number(port) + 1);
const story = (type, name, variant) => encodeURIComponent(`src/components/ui/${type ? type + "/" : ""}${name}.stories.tsx::${variant}`);
const viewport = { width: 760, height: 510 };
const frames = (page, n = 3) => page.evaluate(async n => {
  while (n-- > 0) await new Promise(resolve => requestAnimationFrame(resolve));
}, n);
const primary = async page => {
  const iframe = await page.locator(".preview-pane iframe").first().elementHandle();
  return iframe.contentFrame();
};
const status = frame => frame.evaluate(() => {
  const c = window.__POTTERY_EFFECTS__.canvases[0];
  return { state: c.state, idle: c.idle, ...c.rendered };
});
const canvas = frame => frame.locator('[data-slot="effect-canvas"]').first();
const shot = async frame => decodePng(await canvas(frame).screenshot());
const ui = page => page.locator(".effect-editor");
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

async function open(page, type, name, variant = "Default", lang = "ko") {
  await page.goto(preview + "/__pottery/preview?lang=" + lang + "&story=" + story(type, name, variant));
  await page.waitForFunction(() => document.querySelector("#root")?.childElementCount);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await frames(page);
}

async function loaded(frame, state = "live") {
  await frame.waitForFunction(state => {
    const c = window.__POTTERY_EFFECTS__?.canvases[0];
    if (c?.reason && c.state === "unavailable") throw Error(c.reason + " " + c.error?.message);
    return c?.state === state && c.rendered?.count > 0;
  }, state);
  await frames(frame);
}

async function dashboard(page, name, variant = "Default") {
  await page.goto(home + "/#components/" + story("effects", name, variant));
  await ui(page).waitFor();
  const frame = await primary(page);
  await loaded(frame);
  const toggle = ui(page).locator("button[aria-expanded]").first();
  if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
  await page.locator(`.effect-editor[data-effect-name="${name}"]`).waitFor();
  return frame;
}

async function set(page, label, value) {
  const input = ui(page).getByRole("spinbutton", { name: label + " 값", exact: true });
  await input.fill(String(value));
  await input.press("Enter");
  assert.equal(Number(await input.inputValue()), value, label);
  await frames(page, 5);
}

// Pixel comparisons stay inside the image so a button label or focus ring cannot make a broken filter pass.
function difference(a, b, area = () => true) {
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  let changed = 0, total = 0, sum = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    if (!area(x / a.width, y / a.height)) continue;
    const i = (y * a.width + x) * 4;
    const delta = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    if (delta > 3) changed++;
    sum += delta;
    total++;
  }
  return { share: changed / total, mean: sum / total };
}

// Follow the known upper arc of the halo fixture at 51 angles, outside the
// reflected water. A square mip leaves much more light along the diagonals.
function haloWidths(raw, lit) {
  const { width, height } = raw;
  const scale = Math.min(width, height);
  const radii = [];
  for (let degrees = -75; degrees <= 75; degrees += 3) {
    const a = degrees * Math.PI / 180;
    let outer = 0;
    for (let d = 1; d < 0.21 * scale; d++) {
      const x = Math.floor(width / 2 + Math.sin(a) * (0.288 * scale + d));
      const y = Math.floor(height / 2 + 0.03 * scale - Math.cos(a) * (0.288 * scale + d));
      const i = 4 * (y * width + x);
      const delta = Math.max(lit.data[i] - raw.data[i], lit.data[i + 1] - raw.data[i + 1], lit.data[i + 2] - raw.data[i + 2]);
      if (delta >= 24) outer = d;
    }
    radii.push(outer);
  }
  radii.sort((a, b) => a - b);
  return { median: radii[25], spread: radii[45] - radii[5] };
}

// Width at a single luminance can miss a hard edge at the end of the glow.
// Sample only the faint band above the water, clear of the luminous rim.
function haloFade(raw, lit) {
  const { width, height } = raw;
  const scale = Math.min(width, height);
  const glow = i => Math.max(lit.data[i] - raw.data[i], lit.data[i + 1] - raw.data[i + 1], lit.data[i + 2] - raw.data[i + 2]);
  const slopes = [];
  for (let y = 1; y < height / 2; y++) for (let x = 1; x < width - 1; x++) {
    const u = x - width / 2;
    const v = height / 2 + 0.03 * scale - y;
    if (v < Math.abs(u) * 0.295 || Math.hypot(u, v) < 0.288 * scale + 14) continue;
    const i = 4 * (y * width + x);
    const amount = glow(i);
    if (amount < 8 || amount > 48) continue;
    slopes.push(Math.max(Math.abs(glow(i + 4) - glow(i - 4)), Math.abs(glow(i + 4 * width) - glow(i - 4 * width))));
  }
  assert(slopes.length >= 100, "Missing outer fade");
  slopes.sort((a, b) => a - b);
  return slopes[Math.floor(slopes.length * 0.995)];
}

async function filters(page) {
  for (const [effect, knob] of [["chromatic", "분리 폭"], ["bloom", "강도"], ["progressive-blur", "반경"]]) {
    const frame = await dashboard(page, effect);
    await button(page.locator(".effect-controls"), "일시정지").click();
    await loaded(frame, "still");
    const applied = await shot(frame);
    const source = frame.getByRole("button", { name: "원본 보기" });
    await source.click();
    await loaded(frame, "still");
    const raw = await shot(frame);
    const { share } = difference(applied, raw);
    assert(share > 0.005, effect + " had no visible effect");
    await source.click();
    await loaded(frame, "still");
    assert.equal(difference(applied, await shot(frame)).share, 0, effect + " changed after showing the source");
    await set(page, knob, 0);
    assert.equal(difference(raw, await shot(frame)).share, 0, effect + " did not turn off at zero");
    if (effect === "bloom") {
      const halo = haloWidths(raw, applied);
      assert(halo.median > 12 && halo.spread < halo.median / 3, "Irregular or missing halo " + JSON.stringify(halo));
      await set(page, "강도", 1);
      await set(page, "반경", 0);
      const small = haloWidths(raw, await shot(frame));
      await set(page, "반경", 1);
      const widest = await shot(frame);
      const large = haloWidths(raw, widest);
      assert(large.median > small.median && large.spread < large.median / 3, "Radius failed to widen the halo smoothly");
      const slopes = [applied, widest].map(image => haloFade(raw, image));
      assert(Math.max(...slopes) <= 20, "Abrupt halo fade " + slopes);
      console.log("bloom radius", small, halo, large, "fade", slopes);
    }
    if (effect === "chromatic") {
      await set(page, "분리 폭", 0.014);
      const radial = await shot(frame);
      await ui(page).getByRole("combobox", { name: "방식" }).click();
      await page.getByRole("option", { name: "한 방향" }).click();
      const horizontal = await shot(frame);
      await set(page, "각도", 90);
      const vertical = await shot(frame);
      const center = (x, y) => Math.hypot(x - 0.5, y - 0.5) < 0.08;
      assert(difference(raw, horizontal, center).mean > difference(raw, radial, center).mean * 2, "A directional split must reach the centre");
      assert(difference(horizontal, vertical).share > 0.04, "Rotating the split left the image unchanged");
    }
    if (effect === "progressive-blur") {
      assert.equal(difference(raw, applied, (_, y) => y < 0.45).share, 0, "The sharp region changed");
      assert(difference(raw, applied, (_, y) => y > 0.74).share > 0.25, "No foreground blur");
    }
    console.log(effect, "changed", (share * 100).toFixed(1) + "%, zero and reset match");
  }

  // A small odd-sized mip can reveal steps that disappear at the dashboard size.
  await page.setViewportSize({ width: 360, height: 660 });
  await open(page, "effects", "bloom", "Wide");
  await loaded(page);
  const lit = await shot(page);
  await button(page, "원본 보기").click();
  await loaded(page);
  const raw = await shot(page);
  const fade = haloFade(raw, lit);
  assert(fade <= 20, "Abrupt narrow-screen halo fade " + fade);
  console.log("bloom 360px wide variant, fade", fade);
}

async function editor(page) {
  const main = await dashboard(page, "chromatic");
  const info = ui(page).locator("details.effect-stats");
  const summary = info.locator("summary");
  await summary.waitFor();
  assert.equal(await info.getAttribute("open"), null);
  assert(!/T[12]/.test(await summary.innerText()));
  await summary.click();
  assert.match(await info.innerText(), /T[12].*패스.*렌더 배율/);
  await summary.press("Enter");
  assert.equal(await info.getAttribute("open"), null);
  const prop = name => ui(page).getByRole("slider", { name, exact: true });
  assert.equal(await prop("각도").count(), 0);
  const separation = prop("분리 폭");
  await separation.focus();
  await separation.press("ArrowRight");
  await page.keyboard.press("Shift+Tab");
  assert(await button(ui(page), "분리 폭 되돌리기").evaluate(el => el === document.activeElement));
  await page.keyboard.press("Enter");
  assert(await separation.evaluate(el => el === document.activeElement), "Reset lost keyboard focus");
  assert.equal(await separation.inputValue(), "0.008");
  await ui(page).getByRole("combobox", { name: "방식" }).click();
  await page.getByRole("option", { name: "한 방향" }).click();
  await set(page, "각도", 45);
  assert.equal(await prop("중심 X").count(), 0);
  const input = ui(page).getByRole("spinbutton", { name: "분리 폭 값" });
  await input.focus();
  await input.selectText();
  await input.pressSequentially("0.024");
  assert.equal(await input.inputValue(), "0.024");
  await input.press("Escape");
  assert.equal(await input.inputValue(), "0.008", "Escape should revert the current number entry");
  await set(page, "분리 폭", 0.024);
  await button(ui(page), "설정 비교").click();
  await page.locator(".preview-pane iframe").nth(1).waitFor();
  const other = await (await page.locator(".preview-pane iframe").nth(1).elementHandle()).contentFrame();
  await loaded(main, "still");
  await loaded(other, "still");
  const sameFrame = async () => {
    const a = await status(main), b = await status(other);
    assert.equal(a.time, b.time);
    assert.equal(a.progress, b.progress);
    assert.equal(a.state, "still");
    assert.equal(b.state, "still");
  };
  await sameFrame();
  const initial = await shot(other);
  assert(difference(initial, await shot(main)).share > 0.01);
  const position = page.locator(".effect-controls").getByRole("slider", { name: "스크롤" });
  await position.press("End");
  await frames(page, 5);
  await sameFrame();
  assert.equal((await status(main)).progress, 1);
  await button(ui(page), "조정 초기화").press("Enter");
  assert(await button(ui(page), "효과 조정").evaluate(el => el === document.activeElement), "Reset all lost focus");
  await frames(page, 5);
  assert.equal(difference(initial, await shot(main)).share, 0, "Reset must restore the authored values");
  assert.equal(await prop("중심 X").count(), 1);
  console.log("editor, comparison and reset");
  await page.goto("about:blank");
  const field = await dashboard(page, "aurora");
  await button(page.locator(".effect-controls"), "일시정지").click();
  await loaded(field, "still");
  const base = await shot(field);
  const color = ui(page).getByRole("combobox", { name: "색상 1" });
  const swatch = color.locator(".select-swatch");
  const first = await swatch.evaluate(el => getComputedStyle(el).backgroundColor);
  await color.click();
  await page.getByRole("option", { name: "warning", exact: true }).click();
  await frames(page, 6);
  assert.notEqual(await swatch.evaluate(el => getComputedStyle(el).backgroundColor), first);
  assert(difference(base, await shot(field)).share > 0.01, "Color edit did not reach the shader");
  // Capture the copy payload without touching the developer's clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { async writeText(text) { window.copiedEffect = text; } },
  }));
  await button(ui(page), "변경값 복사").click();
  await button(ui(page), "변경값 복사됨").waitFor();
  const props = JSON.parse(await page.evaluate(() => window.copiedEffect));
  assert.deepEqual(props, { colors: ["--color-warning", "--color-info", "--color-glow-1"] });
  await button(page, "라이트·다크 모드 비교").click();
  const split = page.locator(".preview-pane iframe").nth(1);
  await split.waitFor();
  const dark = await (await split.elementHandle()).contentFrame();
  await loaded(dark, "still");
  assert.equal((await status(field)).time, (await status(dark)).time);
  const darkEdit = await shot(dark);
  await button(ui(page), "조정 초기화").click();
  await frames(page, 6);
  assert(difference(darkEdit, await shot(dark)).share > 0.01, "The other theme kept a stale palette");
  const lightColor = await swatch.evaluate(el => getComputedStyle(el).backgroundColor);
  await button(page, "라이트·다크 모드 비교").click();
  await button(page, "다크 모드로 보기").click();
  await page.waitForFunction(before => getComputedStyle(document.querySelector(".effect-input .select-swatch")).backgroundColor !== before, lightColor);
  console.log("theme-aware color, complete palette copy and shared reset");
}

async function mobile(page) {
  const frame = await dashboard(page, "chromatic");
  for (const [lang, width, field, reset] of [
    ["ko", 360, "분리 폭", "조정 초기화"],
    ["en", 360, "Separation", "Reset changes"],
    ["ko", 320, "분리 폭", "조정 초기화"],
  ]) {
    await page.setViewportSize({ width, height: 720 });
    const language = page.locator(".rail-lang");
    if ((await language.innerText()).trim().toLowerCase() !== lang) await language.tap();
    const slider = ui(page).getByRole("slider", { name: field, exact: true });
    await slider.waitFor();
    await loaded(frame);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const before = await slider.boundingBox();
    const initial = await slider.inputValue();
    const hit = () => slider.evaluate(el => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.left + 0.7 * r.width, r.top + r.height / 2) === el;
    });
    assert(await hit(), field + " is covered on entry");
    await slider.tap({ position: { x: Math.floor(0.7 * before.width), y: Math.round(before.height / 2) } });
    await frames(page, 6);
    assert.notEqual(await slider.inputValue(), initial);
    assert(await hit());
    const after = await slider.boundingBox();
    assert(Math.abs(before.y - after.y) < 1 && Math.abs(before.x - after.x) < 1,
      "First adjustment moved the slider: " + JSON.stringify({ before, after }));
    assert(await page.evaluate(() => Array.from(document.querySelectorAll(".main,.effect-editor,.editor-body,.effect-controls"))
      .every(el => el.scrollWidth <= el.clientWidth)), "Horizontal overflow in controls");
    const image = await page.locator(".preview-pane iframe").first().boundingBox();
    assert(image.y + 150 <= 720 && image.height >= 150, "Preview is hidden behind the editor");
    await button(ui(page), reset).tap();
    assert.equal(await slider.inputValue(), initial);
    console.log(lang, width, "touch edit, stable controls and reset");
  }
}

async function fallback(page) {
  // A release with no next draw must still reach the dock. Switch while the
  // study is at rest and exercise the explicit poster separately.
  const frame = await dashboard(page, "chromatic");
  const props = ui(page).getByRole("slider", { name: "분리 폭" });
  const toolbar = page.locator(".effect-controls");
  const compare = button(ui(page), "설정 비교");
  const poster = button(toolbar, "포스터");
  const source = button(frame, "원본 보기");
  await poster.click();
  await frame.locator("[data-study-poster=lens]").waitFor();
  await ui(page).locator("fieldset:disabled").waitFor();
  assert(await source.isDisabled() && await props.isDisabled() && await compare.isDisabled());
  assert.equal(await poster.getAttribute("aria-pressed"), "true");
  await poster.click();
  await loaded(frame, "still");
  await ui(page).locator("fieldset:enabled").waitFor();
  assert(await source.isEnabled() && await compare.isEnabled());
  await page.emulateMedia({ forcedColors: "active" });
  await toolbar.getByText(/강제 색상/).waitFor();
  assert(await props.isDisabled());
  assert.equal(await toolbar.getByRole("slider").count(), 0);
  await page.emulateMedia({ forcedColors: "none" });
  await loaded(frame, "still");
  await ui(page).locator("fieldset:enabled").waitFor();
  assert(await source.isEnabled());
  console.log("manual poster and forced colors, controls disabled and restored");

  await page.addInitScript(NO_GPU);
  await page.reload();
  await toolbar.getByRole("status").waitFor();
  assert.match(await toolbar.innerText(), /대체 화면/);
  assert(await props.isDisabled() && await compare.isDisabled());
  assert.equal(await toolbar.getByRole("slider").count(), 0);
  await page.setViewportSize(viewport);
  for (const [name, variant] of [["neon"], ["liquid-metal", "Heading"], ["text-mask"], ["svg-mask"], ["chromatic"], ["bloom"], ["progressive-blur"]]) {
    await open(page, "effects", name, variant);
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__?.canvases[0]?.state === "unavailable");
    const visible = page.locator('[data-slot="effect-poster"]').first();
    assert(await visible.isVisible(), name + " has no poster");
    assert.deepEqual(await posterTextFindings(page), [], name + " has unreadable text over the poster");
    if (await page.locator("[data-effect-study]").count()) {
      assert(await button(page, "원본 보기").isDisabled());
      assert(await page.locator("[data-study-poster]").isVisible());
    }
    console.log(name, "WebGL unavailable, fallback visible");
  }
}

async function idle(page) {
  for (const name of ["neon", "liquid-metal", "grain", "ripple", "light-trails", "aurora", "aurora-volume", "dot-field", "flow-field", "grain-gradient",
    "line-waves", "mesh-gradient", "metaballs", "plasma-volume", "silk", "starfield"]) {
    const frame = await dashboard(page, name);
    const toggles = canvas(frame).locator('[data-slot="pause-toggle"]');
    await toggles.waitFor();
    const key = name === "neon" ? "밝기 변화" : name === "grain" ? "적용량" : "속도";
    await set(page, key, 0);
    if (name === "starfield") {
      assert.equal(await toggles.count(), 1, "Twinkle needs its clock");
      await set(page, "반짝임", 0);
    }
    await frame.waitForFunction(() => window.__POTTERY_EFFECTS__.canvases[0].idle);
    assert.equal(await toggles.count(), 0, name + " still has an automatic pause button");
    const stop = await shot(frame);
    const before = await status(frame);
    await page.waitForTimeout(500);
    assert.equal((await status(frame)).count, before.count, name + " still submits frames");
    assert.equal(difference(stop, await shot(frame)).share, 0, name + " did not settle");
    await button(ui(page), "조정 초기화").click();
    await toggles.waitFor();
    await frame.waitForFunction(count => window.__POTTERY_EFFECTS__.canvases[0].rendered.count > count + 2, before.count);
    console.log(name, "stops and restarts");
  }
}


async function pointer(page) {
  for (const effect of ["pointer-stir", "trail"]) {
    await open(page, "effects", effect);
    await loaded(page);
    const stage = await canvas(page).boundingBox();
    const x = Math.round(stage.x + stage.width / 2 - 120), y = Math.round(stage.y + stage.height * 0.6);
    const before = await shot(page);
    for (const step of [4, 80]) {
      await page.mouse.move(x, y);
      await frames(page);
      await page.mouse.move(x + 240, y, { steps: 240 / step });
      const moving = difference(before, await shot(page));
      assert(moving.share > 0.001, `${effect} lost a ${step}px step`);
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__.canvases[0].idle);
      const after = difference(before, await shot(page));
      assert.equal(after.share, 0, effect + " left a mark under a stationary pointer");
      await page.mouse.move(1, 1);
      await frames(page);
      console.log(effect, step, "px steps", (moving.share * 100).toFixed(2) + "% changed, then clear");
    }
  }
  await open(page, "recipes", "tilt-card");
  const tilt = page.locator('[data-slot="tilt-card"]').first();
  await tilt.waitFor();
  await page.mouse.move(360, 235);
  await frames(page);
  await page.evaluate(() => scrollTo(0, 150));
  await frames(page);
  // Keep the pointer still. Another move would conceal a stale bounding box.
  const [expected, actual] = await tilt.evaluate(el => {
    const r = el.getBoundingClientRect();
    return [2 * (235 - r.y) / r.height - 1, parseFloat(el.style.getPropertyValue("--tilt-y"))];
  });
  assert(expected > 0 && Math.abs(expected - actual) < 0.015, `tilt after scroll ${expected} vs ${actual}`);
  await page.mouse.move(375, 235);
  await frames(page);
  assert.equal(await tilt.evaluate(el => parseFloat(el.style.getPropertyValue("--tilt-y"))), actual);
  console.log("stationary tilt after scrolling", actual.toFixed(3));

  await open(page, "recipes", "spotlight-card");
  const card = page.locator('[data-slot="spotlight-card"]').first();
  // The containing list, not the window, scrolls under a stationary pointer.
  const at = await card.evaluate(el => {
    const list = el.parentElement;
    list.style.height = "340px";
    list.style.gridTemplateColumns = "1fr";
    list.style.overflowY = "auto";
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  });
  await page.mouse.move(at.x, at.y);
  await frames(page);
  const moved = await card.evaluate(el => (el.parentElement.scrollTop = 42));
  await frames(page);
  const light = await card.evaluate((el, y) => {
    const expected = y - el.getBoundingClientRect().top;
    return [el.parentElement.scrollTop, expected, parseFloat(el.style.getPropertyValue("--spotlight-y"))];
  }, at.y);
  assert(light[0] === moved && Math.abs(light[1] - light[2]) < 1, "spotlight after nested scroll " + light);
  await page.mouse.move(1, 1);
  await frames(page);
  assert.equal(await card.getAttribute("data-lit"), null);
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-slot="spotlight-ring"]'))
    .some(el => el.parentElement.matches(":has(:focus-visible)") && getComputedStyle(el).opacity === "1"));
  console.log("stationary spotlight after nested scroll, keyboard lighting");
}

async function scenes(page) {
  await open(page, "recipes", "scene-shader");
  await loaded(page);
  const scene = page.locator('[data-slot="scroll-scene"]').first();
  for (const shift of [0, 200, 0]) {
    await scene.evaluate((el, px) => { el.style.marginTop = px + "px"; }, shift);
    await frames(page);
    await scene.evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY + (el.clientHeight - innerHeight) / 2));
    await frames(page, 6);
    const dom = await scene.evaluate(el => -el.getBoundingClientRect().top / (el.clientHeight - innerHeight));
    const gpu = await status(page);
    assert(Math.abs(dom - 0.5) < 0.005 && Math.abs(dom - gpu.progress) < 0.005, `shift ${shift}, DOM ${dom}, shader ${gpu.progress}`);
    console.log("shift", shift, "DOM and shader", dom.toFixed(3), gpu.progress.toFixed(3));
  }
}

async function links(page, engine) {
  await open(page, "recipes", "marquee", "FocusedLink");
  const link = page.locator('a[href="#가람테크"]');
  assert.equal(await link.count(), 1, "An interactive rail must not duplicate links");
  const first = await link.boundingBox();
  await link.click();
  await page.waitForFunction(() => decodeURIComponent(location.hash) === "#가람테크");
  assert.equal((await link.boundingBox()).x, first.x);
  console.log(engine, "marquee link");

  await open(page, "recipes", "scene-stack");
  for (const [y, hash] of [[24, "#draft"], [306, "#draft"], [534, "#review"]]) {
    await page.evaluate(y => { history.replaceState(null, "", location.pathname + location.search); scrollTo(0, y); }, y);
    await frames(page, 5);
    const [x, cy, hit] = await page.locator('a[href="' + hash + '"]').evaluate(a => {
      const r = a.getBoundingClientRect();
      const x = r.x + Math.min(30, r.width / 2), y = r.y + r.height / 2;
      return [x, y, a.contains(document.elementFromPoint(x, y))];
    });
    assert(hit, engine + " covered " + hash + " at " + y);
    await page.mouse.click(x, cy);
    await page.waitForFunction(h => location.hash === h, hash);
  }
  console.log(engine, "stack links at three offsets");

  await open(page, "recipes", "motion-config");
  const card = page.getByText("카드", { exact: true });
  const start = await card.boundingBox();
  await button(page, "카드 옮기기").click();
  await page.waitForFunction(x => [...document.querySelectorAll("div")].some(el =>
    el.textContent === "카드" && !el.childElementCount && el.getBoundingClientRect().left > x + 50), start.x);
  await page.waitForTimeout(600);
  const end = await card.boundingBox();
  assert(end.x > start.x && end.x + end.width <= viewport.width && end.height < 80, "Card clipped after moving");
  console.log(engine, "card moved inside its track");

  await open(page, "recipes", "motion-highlight", "FollowPointer");
  const links = page.locator("a");
  await links.last().hover();
  await page.keyboard.press("Tab");
  await frames(page, 5);
  assert(await page.evaluate(() => document.activeElement?.contains(document.querySelector('[data-slot="motion-highlight-indicator"]'))), "Keyboard focus must win over hover");
  console.log(engine, "keyboard highlight");

  await page.setViewportSize({ width: 360, height: 280 });
  await open(page, "recipes", "scene-steps");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await frames(page, 6);
  const steps = page.locator("a");
  const count = await steps.count();
  assert(count >= 3);
  for (const [i, key] of [[0, "Tab"], [1, "Tab"], [2, "Tab"], [1, "Shift+Tab"], [0, "Shift+Tab"]]) {
    await page.keyboard.press(key);
    await frames(page, 6);
    const rect = await steps.nth(i).evaluate(a => {
      const r = a.getBoundingClientRect();
      return { focused: document.activeElement === a, top: r.top, bottom: r.bottom, height: innerHeight };
    });
    assert(rect.focused && rect.top >= -1 && rect.bottom <= rect.height + 1, `${engine} step ${i} ${JSON.stringify(rect)}`);
  }
  console.log(engine, "360×280 at 200%", "Tab and Shift+Tab");
}


async function scroll(page) {
  await page.setViewportSize({ width: 860, height: 720 });
  for (const [name, variant] of [["pixelate", "ScrollResolve"], ["shape-ring", "ScrollProgress"], ["light-trails", "ScrollBound"], ["starfield", "DeepParallax"]]) {
    await open(page, "effects", name, variant);
    await loaded(page);
    const track = page.locator('[data-effect-scroll="pin"]');
    await track.waitFor();
    let start;
    for (const target of [0, 0.5, 1]) {
      await track.evaluate((el, progress) => {
        scrollTo(0, scrollY + el.getBoundingClientRect().top + progress * (el.offsetHeight - innerHeight));
      }, target);
      await frames(page, 6);
      const progress = (await status(page)).progress;
      assert(Math.abs(progress - target) < 0.01, `${name} at ${target} read ${progress}`);
      const image = await shot(page);
      if (target === 0) start = image;
      if (target === 0.5) assert(difference(start, image).share > 0.001, name + " did not respond to scroll");
    }
    console.log(name, "scroll start, middle and end");
  }
  await open(page, "effects", "chromatic", "ScrollVelocity");
  await loaded(page);
  const quiet = await shot(page);
  await page.mouse.move(300, 200);
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 140);
    await frames(page, 2);
  }
  assert((await page.evaluate(() => scrollY)) > 0);
  assert(difference(quiet, await shot(page)).share > 0.003, "No velocity response");
  await page.waitForFunction(() => window.__POTTERY_EFFECTS__.canvases[0].idle);
  assert.equal(difference(quiet, await shot(page)).share, 0, "Velocity never settled");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-effect-scroll="pass"]').waitFor();
  assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
  console.log("velocity, rest and unpin");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "effects", "starfield", "OneLayer");
  await loaded(page);
  const expected = await canvas(page).evaluate(el => {
    const box = el.getBoundingClientRect();
    return (innerHeight - box.top) / (innerHeight + box.height);
  });
  const actual = (await status(page)).progress;
  assert(Math.abs(actual - expected) < 0.005, `unnamed scene ${expected} vs ${actual}`);
  console.log("canvas pass", actual.toFixed(3));
}

async function glint(page) {
  await open(page, "recipes", "edge-glint");
  const link = page.getByRole("link");
  const glint = page.locator('[data-slot="edge-glint"]');
  const effect = () => glint.evaluate(el => getComputedStyle(el, "::after").animationName);
  const before = await link.boundingBox();
  assert.equal(await effect(), "none");
  await page.keyboard.press("Tab");
  assert.equal(await effect(), "pottery-edge-glint");
  assert.equal(await glint.evaluate(el => getComputedStyle(el, "::after").animationIterationCount), "1");
  await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)).then(() => undefined));
  assert.deepEqual(await link.boundingBox(), before);
  await link.click();
  assert.equal(new URL(page.url()).hash, "#collection");
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await glint.evaluate(el => getComputedStyle(el).display), "none");
  await page.emulateMedia({ forcedColors: "none" });
  await open(page, "recipes", "edge-glint", "ReducedMotion");
  await page.keyboard.press("Tab");
  assert.equal(await effect(), "none");
  assert.equal(await glint.evaluate(el => getComputedStyle(el).display), "none");
  await open(page, "recipes", "edge-glint", "Controlled");
  const action = button(page, "겨울 컬렉션");
  await action.click();
  assert.equal(await action.getAttribute("aria-pressed"), "true");
  assert.equal(await effect(), "pottery-edge-glint");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await glint.evaluate(el => getComputedStyle(el).display), "none");
  assert.equal(await action.getAttribute("aria-pressed"), "true");
  assert.equal(await effect(), "none");
  console.log("one sweep, hit, focus, forced colors and reduced motion");
}

// Run only the changed recipes by passing their names in POTTERY_RECIPES.
async function keys(page, engine) {
  await page.setViewportSize({ width: 360, height: 640 });
  const names = process.env.POTTERY_RECIPES?.split(",") ?? ["marquee","motion-config","motion-highlight","number-roll","parallax-depth","route-transition","scene-expand","scene-horizontal","scene-shader","scene-stack","scene-steps","scene-text-scrub","scroll-reveal","scroll-scene","section-tone-shift","spotlight-card"];
  for (const name of names) for (const lang of ["ko", "en"]) {
    await open(page, "recipes", name, "Keyboard", lang);
    await frames(page);
    const steps = await page.evaluate(() => window.__POTTERY_KEYBOARD__);
    const id = [engine, name, lang].join(" ");
    assert(validKeyboardFlow(steps), "Missing keyboardFlow " + id);
    const amount = page.locator('[data-slot="number-roll"] .sr-only').first();
    const card = page.getByText(lang === "ko" ? "카드" : "Card", { exact: true });
    const start = name === "motion-config" ? await card.boundingBox() : null;
    if (name === "number-roll") assert.equal(await amount.textContent(), lang === "ko" ? "1,284,500원" : "₩1,284,500");
    const error = await runFlow(page, steps, false);
    assert(!error, id + " " + error?.message);
    if (name === "number-roll") assert.equal(await amount.textContent(), lang === "ko" ? "1,312,900원" : "₩1,312,900");
    if (name === "motion-config") {
      assert(start);
      await page.waitForFunction(({ el, x }) => {
        const box = el.getBoundingClientRect();
        return box.left > x + 50 && box.right <= el.parentElement.getBoundingClientRect().right + 1;
      }, { el: await card.elementHandle(), x: start.x });
    }
  }
  console.log(engine, names.length * 2, "localized keyboard flows");
}

async function masks(page) {
  for (const [name, example] of [["reveal", "ScrollBound"], ["shape-capsule", "Plus"], ["shape-circle", "Anchored"], ["shape-rounded-box", "Anchored"]]) {
    await open(page, "effects", name, example);
    await loaded(page);
    if (example !== "ScrollBound") {
      const image = await shot(page);
      const pixel = (x, y) => {
        const i = 4 * (Math.floor(y) * image.width + Math.floor(x));
        return image.data.slice(i, i + 3);
      };
      const backdrop = pixel(image.width * 0.05, image.height * 0.1);
      const filled = (x, y) => pixel(x, y).some((v, i) => Math.abs(v - backdrop[i]) > 20);
      if (example === "Plus") {
        for (const [x, y] of [[0.5, 0.5], [0.5, 0.28], [0.5, 0.72], [0.38, 0.5], [0.62, 0.5]]) {
          assert(filled(image.width * x, image.height * y), "Missing arm at " + [x, y]);
        }
        assert(!filled(image.width * 0.38, image.height * 0.28), "Plus lost its cutout");
      } else {
        const box = await canvas(page).boundingBox();
        const anchor = await page.locator("[data-effect-anchor]").boundingBox();
        const x = anchor.x - box.x + anchor.width / 2, y = anchor.y - box.y + anchor.height / 2;
        const half = name === "shape-circle" ? Math.min(anchor.width, anchor.height) * 0.9 : anchor.width / 2;
        assert(filled(x - half * 0.86, y) && filled(x + half * 0.86, y), name + " missed the anchor");
        assert(!filled(x - half - 8, y) && !filled(x + half + 8, y), name + " escaped the anchor");
      }
      await open(page, "effects", name, "ScrollBound");
      await loaded(page);
    }
    const before = await status(page);
    await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
    await page.waitForFunction(n => window.__POTTERY_EFFECTS__.canvases[0].rendered?.count > n, before.count);
    await frames(page, 5);
    const middle = await status(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(count => window.__POTTERY_EFFECTS__.canvases[0].rendered?.count > count, middle.count);
    await frames(page, 5);
    const after = await status(page);
    assert(before.progress < middle.progress && middle.progress < after.progress, name + " scroll binding did not advance");
    const still = async progress => {
      await page.evaluate(progress => window.__POTTERY_EFFECTS__.preview({ mode: "still", time: 1800, progress }), progress);
      await frames(page, 6);
      const current = await status(page);
      assert.equal(current.progress, progress);
      return shot(page);
    };
    const change = difference(await still(0), await still(1));
    assert(change.share > 0.01, name + " mask unchanged");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "effects", name, "ScrollBound");
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__?.canvases[0]?.rendered?.reduced);
    const start = await status(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await frames(page, 6);
    assert.equal((await status(page)).progress, start.progress);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    console.log(name, "scroll", before.progress, middle.progress, after.progress, "changed", change.share, "reduced", start.progress);
  }
}

async function reflow(page) {
  for (const [name, variant] of [["number-roll", "Keyboard"], ["split-text", "Graphemes"], ["scroll-progress", "Scroll"]]) {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page, "recipes", name, variant);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await frames(page);
    const steps = await page.evaluate(() => window.__POTTERY_FLOW__);
    assert(steps?.length);
    for (const step of steps) {
      assert.equal(await runFlow(page, [step], false), null);
      if (name === "scroll-progress") {
        await frames(page);
        const ratio = await page.locator('[data-slot="scroll-progress"]').evaluate(el => el.getBoundingClientRect().width / el.offsetWidth);
        assert(Math.abs(ratio - (step.scroll.to.progress ?? 1)) < 0.02, "bar " + ratio);
      }
    }
    if (name === "number-roll") assert.equal(await page.locator('[data-slot="number-roll"] .sr-only').first().textContent(), "1,312,900원");
    if (name === "split-text") {
      const spans = page.locator('[data-slot="split-text"]');
      assert(await spans.count());
      assert(await spans.evaluateAll(nodes => nodes.every(el => {
        const spoken = el.querySelector(".sr-only")?.textContent;
        return spoken && spoken === el.querySelector("[aria-hidden=true]")?.textContent;
      })));
    }
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 640 });
      await frames(page, 4);
      const issues = await page.evaluate(() => window.__POTTERY_LAYOUT__());
      assert.deepEqual(issues, [], name + " " + width + " " + JSON.stringify(issues));
    }
    console.log(name, "200% reflow and interaction");
  }
}

async function bounds(page) {
  for (const [name, variant] of [["stat", "LargeNumber"], ["card", "Stress"], ["trace", "LongStep"], ["badge", "LongLabel"], ["chart", "ViewsAndDownloads"]]) {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page, "", name, variant);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await frames(page, 5);
    if (name === "trace") {
      const trigger = page.getByRole("button");
      if (await trigger.getAttribute("aria-expanded") === "false") await trigger.click();
      assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    }
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 640 });
      await frames(page, 6);
      const issues = await page.evaluate(() => window.__POTTERY_LAYOUT__());
      assert.deepEqual(issues, [], name + " " + width + " " + JSON.stringify(issues));
      if (name !== "chart") continue;
      const ticks = await page.locator('[data-slot="chart"] svg text').evaluateAll(nodes => nodes
        .map(n => n.getBoundingClientRect()).filter(r => r.width > 0));
      assert(ticks.length >= 5);
      for (const [i, a] of ticks.entries()) for (const b of ticks.slice(i + 1)) {
        assert(a.right + 1 <= b.left || b.right + 1 <= a.left || a.bottom + 1 <= b.top || b.bottom + 1 <= a.top,
          "Touching chart labels at " + width + " " + JSON.stringify([a, b]));
      }
    }
    if (name === "chart") {
      // Fewer ticks must leave the omitted months available through the keyboard and table.
      assert.equal(await runFlow(page, await page.evaluate(() => window.__POTTERY_KEYBOARD__), false), null);
      assert.equal(await page.getByRole("rowheader", { name: "8월" }).count(), 1);
    }
    console.log(name, "container at double text");
  }
}

async function travel(page) {
  await page.setViewportSize({ width: 960, height: 600 });
  const read = async fraction => {
    await page.evaluate(t => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * t), fraction);
    await frames(page, 6);
    return page.locator('[data-slot="scene-layer"], [data-slot="scroll-reveal"]').evaluateAll(nodes =>
      nodes.map(node => {
        const s = getComputedStyle(node);
        return [s.opacity, s.transform, s.translate, s.scale];
      }));
  };
  for (const name of ["parallax-depth", "scene-expand", "section-tone-shift", "scene-text-scrub", "scroll-reveal"]) {
    for (const reduced of [false, true]) {
      await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
      await open(page, "recipes", name);
      if (name === "scene-expand" && !reduced) await loaded(page);
      const start = await read(0), middle = await read(0.5), end = await read(1);
      assert(start.length, name);
      if (reduced) {
        assert.deepEqual(middle, start, name + " moves at 50% under reduced motion");
        assert.deepEqual(end, start, name + " moves under reduced motion");
      } else {
        assert.notDeepEqual(start, end, name + " inert");
      }
      if (name === "scene-text-scrub") {
        const spoken = page.locator('[data-slot="scene-stage"] .sr-only');
        assert.equal(await spoken.count(), 1);
        assert((await spoken.textContent()).trim().length > 0);
        assert(end.every(([opacity]) => Number(opacity) === 1));
      }
      if (name === "scroll-reveal") assert(end.every(([opacity]) => Number(opacity) === 1));
      console.log(name, reduced ? "reduced" : "scroll", start.length, "layers");
    }
  }
}

const checks = { travel, bounds, reflow, masks, keys, filters, editor, mobile, fallback, idle, pointer, scenes, links, scroll, glint };
for (const profile of profiles) {
  assert(Object.hasOwn(checks, profile), "Unknown profile " + profile);
  const engines = ["links", "keys"].includes(profile) ? [chromium, firefox, webkit] : [chromium];
  for (const engine of engines) {
    const browser = await engine.launch(engine === chromium ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : {});
    try {
      const mobile = ["mobile", "reflow", "bounds"].includes(profile);
      const wide = ["filters", "editor", "fallback", "idle"].includes(profile);
      const page = await browser.newPage({
        viewport: mobile ? { width: 360, height: 720 } : wide ? { width: 1440, height: 900 } : viewport,
        hasTouch: mobile, locale: "ko-KR",
      });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
      page.setDefaultTimeout(25000);
      await checks[profile](page, engine.name());
      assert.deepEqual(errors, []);
      console.log(engine.name(), profile, "passed");
    } finally {
      await browser.close();
    }
  }
}
