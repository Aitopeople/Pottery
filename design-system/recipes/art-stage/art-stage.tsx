import * as React from "react";
import { PauseToggle, usePlayback, useReducedMotionPreference, type PauseLabels } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * One picture of the page's own. The stage decides nothing about what is drawn: it hands the drawing a context
 * and calls it back. It keeps the parts that every canvas needs and that are easy to forget:
 *
 * - the context, its loss and return, and a fallback picture whenever there is no frame to show
 * - the size in device pixels, held to a pixel budget, and one redraw on every resize
 * - a clock that stops off screen, in a hidden tab, while paused and under reduced motion
 * - the pause toggle for a picture that moves on its own (WCAG 2.2.2), and the picture's name
 */

/** A 4K frame. A larger canvas is drawn at a lower resolution and stretched. */
const MAX_PIXELS = 3840 * 2160;
const MAX_DPR = 2;

export interface ArtTools<C> {
  canvas: HTMLCanvasElement;
  /** The context asked for: a `WebGL2RenderingContext`, or a `CanvasRenderingContext2D`. */
  context: C;
  /** Aborts when the drawing is taken down. Pass it to every listener. */
  signal: AbortSignal;
  /** A color token as `[r, g, b, a]`, 0 to 1, in the page's current theme: `color("--color-primary")`. */
  color: (token: `--color-${string}`) => [number, number, number, number];
  /** Ask for one more frame, after a pointer moved something. */
  redraw: () => void;
}

export interface ArtFrame<V> {
  /** Seconds the picture has been playing. It stands still while the picture is paused. */
  time: number;
  /** Seconds since the last frame, at most 0.1. 0 on a frame that only redraws. */
  delta: number;
  /** The canvas in CSS pixels, and how many device pixels each has. */
  width: number;
  height: number;
  scale: number;
  /** True under reduced motion: draw the finished picture, with nothing on its way. */
  still: boolean;
  /** The `values` of this render. */
  values: V;
}

export interface Artwork<V> {
  /**
   * Draw one frame. Return `true` while something the person started is still on its way (a switch that melts one
   * picture into another): the stage then keeps asking even if the picture is paused.
   */
  frame: (frame: ArtFrame<V>) => boolean | void;
  /** Free what the context does not free itself. Listeners go with `signal`. */
  dispose?: () => void;
}

interface Contexts {
  webgl2: WebGL2RenderingContext;
  "2d": CanvasRenderingContext2D;
}

type Name =
  | { /** What the picture shows, for people who cannot see it. */ label: string; decorative?: false }
  | { /** The picture says nothing the text around it does not. */ decorative: true; label?: undefined };

export type ArtStageProps<K extends keyof Contexts, V> = Name & {
  context: K;
  /** Build the drawing. Runs once per context, so keep it outside the component or in `useCallback`. */
  draw: (tools: ArtTools<Contexts[K]>) => Artwork<V>;
  /** What the drawing reads from the page: a switch, a number. A change redraws. */
  values?: V;
  /** Shown until the first frame, without a GPU and after an error: an inline SVG or a local `<img alt="">`. */
  fallback: React.ReactNode;
  /** The picture moves on its own. Default `true`. With `false` it draws only when something changes. */
  loops?: boolean;
  /** Show the pause toggle for a picture that loops. Default `true`; turn it off only when the page has its own. */
  pauseControl?: boolean;
  pauseLabels?: Partial<PauseLabels>;
  /** Told whether the picture is up. Hide a control that would do nothing without it. */
  onLiveChange?: (live: boolean) => void;
  /** Size and place of the stage. */
  className?: string;
};

export function ArtStage<K extends keyof Contexts, V = undefined>(props: ArtStageProps<K, V>) {
  const { context: kind, draw, values, fallback, loops = true, pauseControl = true, pauseLabels, onLiveChange, className } = props;
  const host = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [live, setLive] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const reduced = useReducedMotionPreference(host);
  const playing = usePlayback(host, { paused: paused || !loops });

  // What a frame reads. Kept in a ref: a new value redraws, it does not rebuild the drawing.
  const now = React.useRef({ values: values as V, playing, reduced });
  const wake = React.useRef<() => void>(() => {});
  React.useLayoutEffect(() => {
    now.current = { values: values as V, playing, reduced };
    wake.current();
  }, [values, playing, reduced]);

  const report = React.useRef(onLiveChange);
  React.useLayoutEffect(() => {
    report.current = onLiveChange;
  }, [onLiveChange]);

  React.useEffect(() => {
    const el = host.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    let art: Artwork<V> | undefined;
    let events: AbortController | undefined;
    let frame = 0;
    let last = 0;
    let time = 0;
    let shown = false;
    const size = { width: 0, height: 0, scale: 1 };

    const show = (next: boolean) => {
      if (shown === next) return;
      shown = next;
      setLive(next);
      report.current?.(next);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      events?.abort();
      art?.dispose?.();
      art = undefined;
      show(false);
    };
    const fail = (error: unknown) => {
      stop();
      console.error("ArtStage: the drawing stopped, its fallback is shown.", error);
    };
    const run = (at: number) => {
      frame = 0;
      if (!art || !size.width || !size.height) return;
      const { playing: plays, reduced: still, values: read } = now.current;
      const delta = last ? Math.min((at - last) / 1000, 0.1) : 0;
      if (plays) time += delta;
      let more: boolean | void;
      try {
        more = art.frame({ time, delta, still, values: read, ...size });
      } catch (error) {
        return fail(error);
      }
      show(true);
      if (plays || (more && !still)) {
        last = at;
        frame = requestAnimationFrame(run);
      } else last = 0;
    };
    const redraw = () => {
      if (art && !frame) frame = requestAnimationFrame(run);
    };
    wake.current = redraw;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      const wanted = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const scale = Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height)));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      Object.assign(size, { width, height, scale });
      if (canvas.width !== w || canvas.height !== h) {
        // Setting a size clears the canvas, so the frame that fills it again comes in the same task.
        canvas.width = w;
        canvas.height = h;
        cancelAnimationFrame(frame);
        run(performance.now());
      } else redraw();
    };

    const start = () => {
      const context = canvas.getContext(kind, kind === "webgl2" ? { antialias: true } : undefined) as Contexts[K] | null;
      if (!context) return;
      events = new AbortController();
      try {
        art = draw({ canvas, context, signal: events.signal, color: (token) => readColor(el, token), redraw });
      } catch (error) {
        return fail(error);
      }
      measure();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    resize?.observe(el);
    start();
    return () => {
      wake.current = () => {};
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", start);
      resize?.disconnect();
      stop();
    };
  }, [kind, draw]);

  const name = props.decorative ? { "aria-hidden": true as const } : { role: "img", "aria-label": props.label };
  return (
    <div ref={host} data-slot="art-stage" data-live={live || undefined} data-playing={(live && playing) || undefined} className={cn("relative", className)}>
      <div {...name} data-slot="art-stage-picture" className="absolute inset-0">
        <div data-slot="art-stage-fallback" aria-hidden="true" className={cn("absolute inset-0", live && "invisible")}>
          {fallback}
        </div>
        <canvas ref={canvasRef} aria-hidden="true" className={cn("absolute inset-0 size-full", !live && "invisible")} />
      </div>
      {loops && pauseControl && live && !reduced && (
        <PauseToggle pressed={paused} onPressedChange={setPaused} labels={pauseLabels} className="absolute right-sm bottom-sm z-10" />
      )}
    </div>
  );
}

/** Lets the browser resolve the token (`light-dark()`, `oklch()`, another variable), then reads the pixel back. */
function readColor(el: Element, token: string): [number, number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  el.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) return [0, 0, 0, 1];
  context.canvas.width = context.canvas.height = 1;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255, a / 255];
}
