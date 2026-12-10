import * as React from "react";
import { Toggle } from "@/components/ui/toggle";
import { formatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";
import { highestTier, mountEffect, type EffectHandle, type MountInfo } from "./runtime/mount";
import { planTree, readLayers, type LayerNode } from "./runtime/peers";

export type Poster = "tokens" | "still" | { src: string };

export interface PauseLabels {
  /** The toggle's name, the same pressed or not (`aria-pressed` carries the state). */
  pause: string;
  /** The tooltip while paused. */
  play: string;
}

const LABELS: Record<"en" | "ko", PauseLabels> = {
  en: { pause: "Pause animation", play: "Play animation" },
  ko: { pause: "애니메이션 일시정지", play: "애니메이션 재생" },
};

export function pauseLabels(overrides?: Partial<PauseLabels>): PauseLabels {
  return { ...LABELS[formatLocale()], ...overrides };
}

export interface PauseToggleProps extends Omit<React.ComponentProps<typeof Toggle>, "children" | "aria-label"> {
  labels?: Partial<PauseLabels>;
}

/**
 * Pause control for anything that moves on its own for more than 5 s (WCAG 2.2.2): a Base UI Toggle with
 * `aria-pressed`. Pressed means paused. The choice is not stored.
 */
export function PauseToggle({ labels, className, pressed, ...props }: PauseToggleProps) {
  const l = pauseLabels(labels);
  return (
    <Toggle
      data-slot="pause-toggle"
      aria-label={l.pause}
      title={pressed ? l.play : l.pause}
      pressed={pressed}
      className={cn("size-control-md px-0 bg-surface text-fg shadow-sm", className)}
      {...props}
    >
      {pressed ? (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
          <path d="M5 3.5v9a.5.5 0 0 0 .77.42l7-4.5a.5.5 0 0 0 0-.84l-7-4.5A.5.5 0 0 0 5 3.5Z" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
          <rect x="4" y="3" width="3" height="10" rx="0.75" />
          <rect x="9" y="3" width="3" height="10" rx="0.75" />
        </svg>
      )}
    </Toggle>
  );
}

export interface EffectCanvasProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What shows before the first frame, after a context loss and without WebGL2. A `src` must be a local file. */
  poster?: Poster;
  /** A string makes the canvas `role="img"` with this name; without one it is `aria-hidden`. */
  label?: string;
  /** The ScrollScene whose progress feeds `scroll` bindings and Ctx.progress. */
  scene?: string;
  /** `"auto"`: a pause toggle shows when the canvas moves on its own. `"none"`: the page renders its own. */
  pauseControl?: "auto" | "none";
  /** Ctx.seed. */
  seed?: number;
  pauseLabels?: Partial<PauseLabels>;
  /** Layers: components made by `layer()`. */
  children?: React.ReactNode;
}

/**
 * Stacks effect layers into one WebGL2 canvas. The container carries `data-state` (`poster`, `compiling`,
 * `live`, `still`, `paused`, `unavailable`), `data-tier` and `data-passes`.
 */
export function EffectCanvas({
  poster = "tokens",
  label,
  scene,
  pauseControl = "auto",
  seed = 0,
  pauseLabels: labels,
  className,
  children,
  ...props
}: EffectCanvasProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const surface = React.useRef<HTMLDivElement>(null);
  const handle = React.useRef<EffectHandle | null>(null);
  const nodes = React.useMemo(() => readLayers(children), [children]);
  const mounted = React.useRef<{ nodes: LayerNode[]; scene?: string; seed: number } | null>(null);
  const [info, setInfo] = React.useState<MountInfo | null>(null);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (!surface.current || !host.current) return;
    mounted.current = { nodes, scene, seed };
    const h = mountEffect(surface.current, { nodes, scene, seed, host: host.current, planner: planTree, onChange: setInfo });
    handle.current = h;
    return () => {
      h.destroy();
      handle.current = null;
      mounted.current = null;
    };
    // Mount once; later changes go through update() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const m = mounted.current;
    if (!handle.current || !m) return;
    if (m.nodes === nodes && m.scene === scene && m.seed === seed) return;
    mounted.current = { nodes, scene, seed };
    handle.current.update(nodes, { scene, seed });
  }, [nodes, scene, seed]);

  const onPause = (next: boolean) => {
    setPaused(next);
    handle.current?.setPaused(next);
  };

  const state = info?.state;
  const showToggle = pauseControl === "auto" && info?.movesOnItsOwn === true && (state === "live" || state === "paused");

  return (
    <div
      ref={host}
      data-slot="effect-canvas"
      data-state="poster"
      data-tier={highestTier(nodes)}
      // The design system avoids conflicting utilities instead of merging them: a position in className
      // (`absolute inset-0` for a background) replaces the default `relative`.
      className={cn("group/effect", !hasPosition(className) && "relative", className)}
      {...props}
    >
      <div
        ref={surface}
        data-slot="effect-surface"
        {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
        className="absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <PosterLayer poster={poster} nodes={nodes} />
      </div>
      {showToggle && <PauseToggle pressed={paused} onPressedChange={onPause} labels={labels} className="absolute right-sm bottom-sm" />}
    </div>
  );
}

const hidden = "group-data-[state=live]/effect:invisible group-data-[state=still]/effect:invisible group-data-[state=paused]/effect:invisible";

function PosterLayer({ poster, nodes }: { poster: Poster; nodes: LayerNode[] }) {
  if (typeof poster === "object" && isLocal(poster.src)) {
    return <img data-slot="effect-poster" src={poster.src} alt="" className={cn("absolute inset-0 size-full object-cover", hidden)} />;
  }
  return (
    <div
      data-slot="effect-poster"
      data-poster={typeof poster === "string" ? poster : "tokens"}
      className={cn("absolute inset-0", hidden)}
      style={{ background: tokenGradient(nodes) }}
    />
  );
}

function hasPosition(className: string | undefined): boolean {
  return /(?:^|\s)(?:[\w-]+:)*(?:static|fixed|absolute|relative|sticky)(?=\s|$)/.test(className ?? "");
}

/** Remote posters are not loaded: nothing on an effect is fetched from another origin. */
function isLocal(src: string): boolean {
  return !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(src) && !/^(?:https?|data|blob):/i.test(src);
}

/** A CSS gradient from the token colors of the layers, bottom layer first: the same colors as the effect. */
export function tokenGradient(nodes: LayerNode[]): string | undefined {
  const tokens: string[] = [];
  const add = (v: unknown) => {
    if (typeof v === "string" && v.startsWith("--")) tokens.push(`var(${v})`);
    else if (typeof v === "string" && v.startsWith("var(")) tokens.push(v);
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === "object" && "color" in v) add((v as { color: unknown }).color);
  };
  const walk = (list: LayerNode[]) => {
    for (const n of list) {
      if (!n.common.visible) continue;
      for (const [name, spec] of Object.entries(n.effect.props)) {
        if (spec.type === "color" || spec.type === "colors" || spec.type === "ramp") add(name in n.props ? n.props[name] : spec.default);
      }
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  const unique = [...new Set(tokens)].slice(0, 6);
  if (unique.length === 0) return undefined;
  if (unique.length === 1) return unique[0];
  return `linear-gradient(135deg, ${unique.join(", ")})`;
}
