import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MountInfo, MountOptions } from "./runtime/mount";
import type { EffectDefinition } from "./runtime/peers";

// The canvas is tested here without WebGL: the runtime is replaced by a handle the test drives. The real
// runtime runs in a browser in runtime/mount.slow.test.ts.
const mounts: { options: MountOptions; handle: { update: ReturnType<typeof vi.fn>; setPaused: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn> } }[] = [];
vi.mock("./runtime/mount", async (original) => {
  const real = await original<typeof import("./runtime/mount")>();
  return {
    ...real,
    mountEffect: (_el: HTMLElement, options: MountOptions) => {
      const handle = { id: "e", state: "poster", update: vi.fn(), setPaused: vi.fn(), destroy: vi.fn() };
      mounts.push({ options, handle });
      return handle;
    },
  };
});

const { EffectCanvas, PauseToggle, tokenGradient } = await import("./canvas");

/** The fields a definition has that these tests do not read. */
const blank = { description: { en: "", ko: "" }, glsl: "", uses: [], mood: [], extra: {} };

const gradient: EffectDefinition = {
  ...blank,
  name: "mesh-gradient",
  kind: "generator",
  tier: "T1",
  props: {
    colors: { type: "colors", default: ["--color-brand-500", "--color-info-500"] },
    speed: { type: "number", default: 0.4, range: [0, 2] },
  },
};
const glow: EffectDefinition = { ...blank, name: "glow", kind: "pointwise", tier: "T2", props: { tint: { type: "color", default: "--color-warning-500" } } };

/** What layer() makes: a component that renders nothing and carries its definition as `effect`. */
const asLayer = (effect: EffectDefinition) => Object.assign((_props: Record<string, unknown>) => null, { effect });
const MeshGradient = asLayer(gradient);
const Glow = asLayer(glow);

const live = (over: Partial<MountInfo> = {}) =>
  act(() => mounts.at(-1)!.options.onChange!({ state: "live", movesOnItsOwn: true, passes: 1, tier: "T1", ...over }));

afterEach(() => {
  mounts.length = 0;
  document.documentElement.lang = "en";
});

describe("EffectCanvas", () => {
  it("reads its layer children into nodes, bottom first, and mounts the runtime once", () => {
    const { rerender } = render(
      <EffectCanvas>
        <MeshGradient speed={1} />
        <>
          <Glow id="glow" opacity={0.5} />
        </>
        <span>not a layer</span>
      </EffectCanvas>,
    );
    expect(mounts).toHaveLength(1);
    const nodes = mounts[0].options.nodes;
    expect(nodes.map((n) => [n.id, n.effect.name])).toEqual([
      ["#0", "mesh-gradient"],
      ["glow", "glow"],
    ]);
    expect(nodes[0].props).toEqual({ speed: 1 });
    expect(nodes[1].common).toEqual({ blend: "normal", opacity: 0.5, visible: true });
    rerender(
      <EffectCanvas>
        <MeshGradient speed={2} />
      </EffectCanvas>,
    );
    expect(mounts).toHaveLength(1);
    expect(mounts[0].handle.update).toHaveBeenCalledTimes(1);
    expect(mounts[0].handle.update.mock.calls[0][0][0].props).toEqual({ speed: 2 });
  });

  it("is relative unless its className positions it", () => {
    const { container, rerender } = render(
      <EffectCanvas>
        <MeshGradient />
      </EffectCanvas>,
    );
    const host = () => container.querySelector('[data-slot="effect-canvas"]')!.className.split(" ");
    expect(host()).toContain("relative");
    rerender(
      <EffectCanvas className="absolute inset-0">
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(host()).not.toContain("relative");
    expect(host()).toContain("absolute");
    rerender(
      <EffectCanvas className="md:fixed inset-0">
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(host()).not.toContain("relative");
  });

  it("is aria-hidden without a label and an image with one", () => {
    const { container, rerender } = render(
      <EffectCanvas>
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(container.querySelector('[data-slot="effect-surface"]')?.getAttribute("aria-hidden")).toBe("true");
    rerender(
      <EffectCanvas label="Soft brand colors drifting">
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(screen.getByRole("img", { name: "Soft brand colors drifting" }).dataset.slot).toBe("effect-surface");
  });

  it("starts as a poster with the highest tier inside, and paints the token colors as a gradient", () => {
    const { container } = render(
      <EffectCanvas className="absolute inset-0">
        <MeshGradient />
        <Glow />
      </EffectCanvas>,
    );
    const host = container.firstElementChild as HTMLElement;
    expect(host?.getAttribute("data-state")).toBe("poster");
    expect(host?.getAttribute("data-tier")).toBe("T2");
    expect(host.className).toContain("absolute");
    const poster = container.querySelector('[data-slot="effect-poster"]') as HTMLElement;
    expect(poster.style.background).toContain("var(--color-brand-500)");
    expect(poster.style.background).toContain("var(--color-warning-500)");
  });

  it("uses a solid theme token for readable sources and reports when comparisons are available", () => {
    const availability = vi.fn();
    const { container, rerender } = render(
      <EffectCanvas poster="--color-surface-inverse" onAvailabilityChange={availability}><Glow /></EffectCanvas>,
    );
    const poster = () => (container.querySelector('[data-slot="effect-poster"]') as HTMLElement).style.background;
    expect(poster()).toBe("var(--color-surface-inverse, var(--color-surface))");
    expect(availability).toHaveBeenLastCalledWith(false);
    live();
    expect(availability).toHaveBeenLastCalledWith(true);
    live({ state: "compiling" });
    expect(availability).toHaveBeenLastCalledWith(true);
    live({ state: "unavailable" });
    expect(availability).toHaveBeenLastCalledWith(false);
    live({ state: "still" });
    expect(availability).toHaveBeenLastCalledWith(true);
    rerender(<EffectCanvas poster="--color-x), url(invalid)"><Glow /></EffectCanvas>);
    expect(poster()).toBe("var(--color-warning-500)");
  });

  it("uses a local poster image and refuses a remote one", () => {
    const { container, rerender } = render(
      <EffectCanvas poster={{ src: "/posters/hero.webp" }}>
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/posters/hero.webp");
    rerender(
      <EffectCanvas poster={{ src: "https://cdn.example.com/hero.webp" }}>
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(container.querySelector("img")).toBeNull();
  });

  it("only loads local dark posters and falls back to the default, then the token gradient", () => {
    const canvas = (darkSrc: string) => (
      <EffectCanvas data-color-scheme="dark" poster={{ src: "/day.webp", darkSrc }}>
        <MeshGradient />
      </EffectCanvas>
    );
    const { container, rerender } = render(canvas("//cdn.example.com/night.webp"));
    const image = () => container.querySelector("img")!;
    expect(image().getAttribute("src")).toBe("/day.webp");
    rerender(canvas("/night.webp"));
    expect(image().getAttribute("src")).toBe("/night.webp");
    fireEvent.error(image());
    expect(image().getAttribute("src")).toBe("/day.webp");
    fireEvent.error(image());
    expect(container.querySelector('[data-poster="tokens"]')).toBeTruthy();
  });

  it("shows a pause toggle once the canvas moves on its own, and pausing stops the runtime", async () => {
    render(
      <EffectCanvas>
        <MeshGradient />
      </EffectCanvas>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    live({ movesOnItsOwn: false });
    expect(screen.queryByRole("button")).toBeNull();
    live();
    const toggle = screen.getByRole("button", { name: "Pause animation" });
    expect(toggle?.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(toggle);
    expect(mounts[0].handle.setPaused).toHaveBeenLastCalledWith(true);
    expect(toggle?.getAttribute("aria-pressed")).toBe("true");
    // Same name in both states; the tooltip says what a press does now.
    expect(toggle.getAttribute("aria-label")).toBe("Pause animation");
    expect(toggle?.getAttribute("title")).toBe("Play animation");
  });

  it("restores only the matching scene's explicit pause after navigation", async () => {
    const first = render(<EffectCanvas scene="orbit"><MeshGradient /></EffectCanvas>);
    live();
    await userEvent.click(screen.getByRole("button"));
    first.unmount();
    const next = render(<EffectCanvas scene="other"><MeshGradient /></EffectCanvas>);
    expect(mounts.at(-1)!.options.paused).toBe(false);
    next.rerender(<EffectCanvas scene="orbit"><MeshGradient /></EffectCanvas>);
    expect(mounts.at(-1)!.options.paused).toBe(true);
    live({ state: "paused" });
    await userEvent.click(screen.getByRole("button"));
    expect(sessionStorage.getItem("pottery.effect.paused.orbit")).toBeNull();
  });

  it("renders no toggle with pauseControl none", () => {
    render(
      <EffectCanvas pauseControl="none">
        <MeshGradient />
      </EffectCanvas>,
    );
    live();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("unmounts the runtime with the component", () => {
    const { unmount } = render(
      <EffectCanvas>
        <MeshGradient />
      </EffectCanvas>,
    );
    unmount();
    expect(mounts[0].handle.destroy).toHaveBeenCalled();
  });
});

describe("PauseToggle", () => {
  it("speaks Korean on a Korean page", () => {
    document.documentElement.lang = "ko";
    render(<PauseToggle pressed onPressedChange={() => {}} />);
    const toggle = screen.getByRole("button", { name: "애니메이션 일시정지" });
    expect(toggle?.getAttribute("title")).toBe("애니메이션 재생");
  });
});

describe("tokenGradient", () => {
  it("is undefined without token colors, one color alone, and skips hidden layers", () => {
    const node = (effect: EffectDefinition, visible = true) => ({ id: "0", effect, props: {}, common: { blend: "normal" as const, opacity: 1, visible } });
    expect(tokenGradient([])).toBeUndefined();
    expect(tokenGradient([node(glow)])).toBe("var(--color-warning-500)");
    expect(tokenGradient([node(gradient, false), node(glow)])).toBe("var(--color-warning-500)");
  });
});
