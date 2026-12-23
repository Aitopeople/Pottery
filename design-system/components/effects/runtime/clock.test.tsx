import { describe, expect, it } from "vitest";
import { DT_MAX_MS, FrameClock, clampDt, refreshInterval, refreshesPerFrame, wrapTime, type FrameTick, type Scheduler } from "./clock";

/** A scheduler the test steps by hand, one display refresh at a time. */
function manual(refreshMs = 1000 / 60) {
  let now = 0;
  let next: ((t: number) => void) | null = null;
  let id = 0;
  const scheduler: Scheduler = {
    request(cb) {
      next = cb;
      return ++id;
    },
    cancel() {
      next = null;
    },
  };
  return {
    scheduler,
    get scheduled() {
      return next !== null;
    },
    /** Advance `n` refreshes, running the frame callback at each. */
    step(n = 1, gap = refreshMs) {
      for (let i = 0; i < n; i++) {
        now += gap;
        const cb = next;
        next = null;
        cb?.(now);
      }
    },
  };
}

function setup(opts: { wantsMore?: (t: FrameTick) => boolean } = {}) {
  const m = manual();
  const ticks: FrameTick[] = [];
  const clock = new FrameClock((t) => {
    ticks.push(t);
    return opts.wantsMore?.(t) ?? false;
  }, m.scheduler);
  const drawn = () => ticks.filter((t) => t.draw).length;
  return { m, clock, ticks, drawn };
}

const visible = { onScreen: true, pageVisible: true, ready: true } as const;

describe("time", () => {
  it("clamps dt to [0.5 ms, 100 ms]", () => {
    expect(clampDt(0)).toBe(0.5);
    expect(clampDt(16)).toBe(16);
    expect(clampDt(5000)).toBe(DT_MAX_MS);
  });

  it("wraps time to [0, 1000) s", () => {
    expect(wrapTime(1000.5)).toBeCloseTo(0.5);
    expect(wrapTime(-1)).toBeCloseTo(999);
    expect(wrapTime(12.25)).toBe(12.25);
  });

  it("adds the first-frame offset to Ctx.time", () => {
    const { clock } = setup();
    clock.offsetMs = 800;
    clock.elapsedMs = 1200;
    expect(clock.time).toBeCloseTo(2);
  });
});

describe("frame loop", () => {
  it("does not loop when nothing animates: one frame per invalidate, then idle", () => {
    const { m, clock, drawn } = setup();
    clock.set(visible);
    expect(drawn()).toBe(0);
    m.step();
    expect(drawn()).toBe(1);
    expect(clock.idle).toBe(true);
    m.step(5);
    expect(drawn()).toBe(1);
    clock.invalidate();
    m.step();
    expect(drawn()).toBe(2);
    expect(clock.idle).toBe(true);
  });

  it("caps continuous motion at 30 fps on a 60 Hz display, with time advancing by timestamps", () => {
    const { m, clock, ticks, drawn } = setup();
    clock.setContinuous(true);
    clock.set(visible);
    m.step(61);
    // The first tick draws at once (it was asked for); after that every other refresh.
    expect(drawn()).toBe(31);
    expect(clock.elapsedMs).toBeCloseTo(1000, 0);
    expect(ticks.filter((t) => t.draw).slice(2).every((t) => Math.abs(t.dt - 1000 / 30) < 0.01)).toBe(true);
  });

  it("draws every refresh at 60 fps", () => {
    const { m, clock, drawn } = setup();
    clock.setContinuous(true);
    clock.setFps(60);
    clock.set(visible);
    m.step(60);
    expect(drawn()).toBe(60);
  });

  it.each([
    [50, 50, 25],
    [59.94, 59.94, 29.97],
    [75, 75, 37.5],
    [90, 45, 30],
    [100, 50, 100 / 3],
    [120, 60, 30],
    [144, 72, 36],
    [165, 55, 33],
    [240, 60, 30],
  ])("stays in step with a %i Hz display: %f fps for 60, %f for 30", (hz, fast, slow) => {
    for (const [target, rate] of [[60, fast], [30, slow]] as const) {
      const { m, clock, ticks } = setup();
      clock.setContinuous(true);
      clock.setFps(target);
      clock.set(visible);
      m.step(30, 1000 / hz);
      ticks.length = 0;
      m.step(hz * 2, 1000 / hz);
      const dts = ticks.filter((t) => t.draw).slice(1).map((t) => t.dt);
      expect(1000 / dts[0]).toBeCloseTo(rate, 1);
      expect(Math.max(...dts) - Math.min(...dts)).toBeLessThan(0.01);
    }
  });

  it("reads the display's rate through missed refreshes and rounded timestamps", () => {
    expect(refreshInterval([])).toBeCloseTo(1000 / 60);
    const missed = Array.from({ length: 24 }, (_, i) => (i % 3 ? 2 : 1) * (1000 / 144));
    expect(refreshInterval(missed)).toBeCloseTo(1000 / 144);
    const rounded = Array.from({ length: 24 }, (_, i) => Math.round(((i + 1) * 1000) / 144) - Math.round((i * 1000) / 144));
    expect(refreshesPerFrame(refreshInterval(rounded), 60)).toBe(2);
  });

  it("does not jump after a long stall", () => {
    const { m, clock } = setup();
    clock.setContinuous(true);
    clock.setFps(60);
    clock.set(visible);
    m.step(2);
    const before = clock.elapsedMs;
    m.step(1, 3000);
    expect(clock.elapsedMs - before).toBe(DT_MAX_MS);
  });

  it("stops fully off screen and in a hidden tab, and does not count the time away", () => {
    const { m, clock, drawn } = setup();
    clock.setContinuous(true);
    clock.set(visible);
    m.step(10);
    clock.set({ onScreen: false });
    expect(clock.idle).toBe(true);
    const at = clock.elapsedMs;
    const frames = drawn();
    m.step(100);
    expect(drawn()).toBe(frames);
    clock.set({ onScreen: true });
    m.step(1, 5000);
    // The first frame back draws the time where it stopped.
    expect(clock.elapsedMs).toBe(at);
    clock.set({ pageVisible: false });
    expect(clock.idle).toBe(true);
  });

  it("holds time while paused or under reduced motion, but still draws an asked-for frame", () => {
    const { m, clock, drawn } = setup();
    clock.setContinuous(true);
    clock.set(visible);
    m.step(4);
    clock.set({ paused: true });
    expect(clock.idle).toBe(true);
    const at = clock.elapsedMs;
    clock.invalidate();
    m.step(3);
    expect(clock.elapsedMs).toBe(at);
    clock.set({ paused: false, reduced: true });
    expect(clock.advancing).toBe(false);
    expect(clock.movesOnItsOwn).toBe(false);
    const frames = drawn();
    m.step(10);
    expect(drawn()).toBe(frames);
  });

  it("renders a still once, wherever the canvas is, and never loops", () => {
    const { m, clock, drawn } = setup();
    clock.setContinuous(true);
    clock.set({ ready: true, still: true });
    clock.seek(1200);
    m.step(10);
    expect(drawn()).toBe(1);
    expect(clock.elapsedMs).toBe(1200);
    expect(clock.idle).toBe(true);
  });

  it("keeps ticking while the frame says something is settling, then stops", () => {
    let settle = 3;
    // Settling frames are capped like any other: the handler counts only the ticks that draw.
    const { m, clock, drawn } = setup({ wantsMore: (t) => (t.draw ? --settle > 0 : true) });
    clock.set(visible);
    m.step(10);
    expect(drawn()).toBe(3);
    expect(clock.idle).toBe(true);
  });

  it("schedules nothing before a program is ready", () => {
    const { m, clock } = setup();
    clock.setContinuous(true);
    clock.set({ onScreen: true, ready: false });
    expect(m.scheduled).toBe(false);
    expect(clock.idle).toBe(true);
  });
});
