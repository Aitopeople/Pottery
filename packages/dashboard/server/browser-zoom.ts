import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PwContext, PwPage, VerifyFinding } from "./verify.js";

interface Worker {
  evaluate<T>(script: string): Promise<T>;
}
interface ZoomContext extends PwContext {
  pages(): PwPage[];
  serviceWorkers(): Worker[];
  waitForEvent(event: "serviceworker", options: { timeout: number }): Promise<Worker>;
}
export interface ZoomLauncher {
  launchPersistentContext(dir: string, options: Record<string, unknown>): Promise<ZoomContext>;
}

export interface ZoomReading {
  percent: number;
  width: number;
  height: number;
  dpr: number;
}

// A fresh temporary browser profile per target isolates origin-wide zoom and storage.
// Extensions need full Chromium. The ordinary headless shell cannot run this check.
export async function zoomContext(chromium: ZoomLauncher, options: Record<string, unknown>) {
  const path = ["../../runtime/zoom/", "../runtime/zoom/"]
    .map(dir => fileURLToPath(new URL(dir, import.meta.url)))
    .find(dir => existsSync(join(dir, "manifest.json")));
  if (!path) throw new Error("Missing Pottery zoom extension");
  return chromium.launchPersistentContext("", {
    ...options, channel: "chromium", headless: true,
    args: ["--force-device-scale-factor=1", "--force-color-profile=srgb",
      `--disable-extensions-except=${path}`, `--load-extension=${path}`],
  });
}

export async function checkZoom(context: ZoomContext, page: PwPage, settle: string, readings: ZoomReading[], findings: VerifyFinding[]) {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker", { timeout: 10_000 });
  const measure = () => page.evaluate<Omit<ZoomReading, "percent">>("({width:innerWidth,height:innerHeight,dpr:devicePixelRatio})");
  const initial = await measure();
  readings.push({ percent: 100, ...initial });
  for (const percent of [110, 125, 150, 175, 200]) {
    const factor = percent / 100;
    const actual = await worker.evaluate<number>(`(async () => {
      const [tab] = await chrome.tabs.query({active: true});
      await chrome.tabs.setZoom(tab.id, ${factor});
      return chrome.tabs.getZoom(tab.id);
    })()`);
    if (Math.abs(actual - factor) > 0.001) throw new Error(`Chromium zoom ${percent}% unavailable`);
    await page.waitForFunction(`Math.abs(innerWidth - ${initial.width / factor}) <= 1 &&
      Math.abs(devicePixelRatio - ${initial.dpr * factor}) < 0.01`, null, { timeout: 5000 });
    await page.evaluate(settle);
    readings.push({ percent, ...await measure() });
    // The main audit runs the interaction and axe at the final level.
    if (percent === 200) break;
    const issues = await page.evaluate<VerifyFinding[]>("window.__POTTERY_LAYOUT__()");
    for (const issue of issues) findings.push({ ...issue, message: `${percent}% · ${issue.message}` });
  }
}
