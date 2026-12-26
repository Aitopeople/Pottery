import * as React from "react";
import { PauseToggle, pauseLabels, type PauseLabels } from "@/lib/pause-toggle";
import { cn } from "@/lib/utils";
import { useThemeImage } from "@/lib/theme-image";
import { highestTier, mountEffect, type EffectHandle, type MountInfo } from "./runtime/mount";
import { planTree, readLayers, type LayerNode } from "./runtime/peers";

// Only the dashboard installs this bridge. It reads authored nodes in the same frame.
// No shader code, callbacks or bindings need to cross the preview's origin boundary.
type PreviewWindow = Window & {
  __POTTERY_EFFECT_EDITOR__?: (source: {
    host: HTMLDivElement;
    nodes: LayerNode[];
    apply(nodes: LayerNode[]): void;
  }) => () => void;
};

/** Use a solid surface token behind DOM text or supply local images. A failed image falls back to the token gradient. */
export type Poster = "tokens" | "still" | `--color-${string}` | { src: string; darkSrc?: string };

// The pause control is the motion base's; the effects runtime re-exports it for pages that import it from here.
export { PauseToggle, pauseLabels };
export type { PauseLabels, PauseToggleProps } from "@/lib/pause-toggle";

export interface EffectCanvasProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What shows before the first frame, after a context loss and without WebGL2. A `src` must be a local file. */
  poster?: Poster;
  /** Availability of a real frame for controls that depend on the effect, such as a source comparison. */
  onAvailabilityChange?: (available: boolean) => void;
  /** A string makes the canvas `role="img"` with this name; without one it is `aria-hidden`. */
  label?: string;
  /** The ScrollScene whose progress feeds `scroll` bindings and Ctx.progress. */
  scene?: string;
  /** `"auto"`: a pause toggle shows when the canvas moves on its own. `"none"`: the page renders its own. */
  pauseControl?: "auto" | "none";
  /** Ctx.seed. */
  seed?: number;
  /** Remember the user's pause in this tab across route remounts. Defaults to the scene id when supplied. */
  pauseKey?: string;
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
  onAvailabilityChange,
  label,
  scene,
  pauseControl = "auto",
  seed = 0,
  pauseKey = scene,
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
  const storageKey = pauseKey ? "pottery.effect.paused." + pauseKey : null;

  React.useEffect(() => {
    if (!surface.current || !host.current) return;
    mounted.current = { nodes, scene, seed };
    let held = false;
    try {
      held = !!storageKey && sessionStorage.getItem(storageKey) === "1";
    } catch {
      // Storage may be blocked in an embedded preview. The local toggle still works.
    }
    setPaused(held);
    const h = mountEffect(surface.current, { paused: held, nodes, scene, seed, host: host.current, planner: planTree, onChange: setInfo });
    handle.current = h;
    return () => {
      h.destroy();
      handle.current = null;
      mounted.current = null;
    };
    // Remount when the identity changes. Other changes use update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  React.useEffect(() => {
    const m = mounted.current;
    if (!handle.current || !m) return;
    if (m.nodes === nodes && m.scene === scene && m.seed === seed) return;
    mounted.current = { nodes, scene, seed };
    handle.current.update(nodes, { scene, seed });
  }, [nodes, scene, seed]);

  React.useEffect(() => {
    const h = handle.current;
    const container = host.current;
    if (!h || !container) return;
    return (window as PreviewWindow).__POTTERY_EFFECT_EDITOR__?.({
      host: container,
      nodes,
      apply(next) {
        if (handle.current === h) h.update(next);
      },
    });
  }, [nodes, scene, seed, storageKey]);

  const onPause = (next: boolean) => {
    setPaused(next);
    handle.current?.setPaused(next);
    if (!storageKey) return;
    try {
      if (next) sessionStorage.setItem(storageKey, "1");
      else sessionStorage.removeItem(storageKey);
    } catch {
      // Keep the in-memory choice.
    }
  };

  const state = info?.state;
  // Keep focus during a short recompile when swapping layers. The poster and
  // unavailable states explicitly withdraw controls that require a rendered frame.
  const available = state === "compiling" ? undefined : state === "live" || state === "still" || state === "paused";
  React.useEffect(() => {
    if (available !== undefined) onAvailabilityChange?.(available);
  }, [available, onAvailabilityChange]);
  const showToggle = pauseControl === "auto" && info?.movesOnItsOwn === true && (state === "live" || state === "paused");

  return (
    <div
      ref={host}
      data-slot="effect-canvas"
      data-state="poster"
      data-tier={highestTier(nodes)}
      // The design system avoids conflicting utilities instead of merging them: a position in className
      // (`absolute inset-0` for a background) replaces the default `relative`.
      className={cn("group/effect pointer-events-none", !hasPosition(className) && "relative", className)}
      {...props}
    >
      <div
        ref={surface}
        data-slot="effect-surface"
        {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
        className="absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <PosterLayer key={typeof poster === "string" ? poster : JSON.stringify([poster.src, poster.darkSrc])} poster={poster} nodes={nodes} />
      </div>
      {showToggle && <PauseToggle pressed={paused} onPressedChange={onPause} labels={labels} className="pointer-events-auto absolute z-10 end-sm bottom-sm" />}
    </div>
  );
}

const hidden = "group-data-[state=live]/effect:invisible group-data-[state=still]/effect:invisible group-data-[state=paused]/effect:invisible";

function PosterLayer({ poster, nodes }: { poster: Poster; nodes: LayerNode[] }) {
  const solid = typeof poster === "string" && /^--color-[a-zA-Z0-9_-]+$/.test(poster) ? `var(${poster}, var(--color-surface))` : undefined;
  const local = typeof poster === "object" && isLocal(poster.src) ? poster : undefined;
  const source = useThemeImage(local?.src, local?.darkSrc && isLocal(local.darkSrc) ? local.darkSrc : undefined);
  if (source.src) {
    return <img key={source.src} data-slot="effect-poster" {...source} alt="" className={cn("absolute inset-0 size-full object-cover", hidden)} />;
  }
  return (
    <div
      data-slot="effect-poster"
      data-poster={typeof poster === "string" ? poster : "tokens"}
      className={cn("absolute inset-0", hidden)}
      style={{ background: solid ?? tokenGradient(nodes) ?? "var(--color-surface)" }}
    />
  );
}

function hasPosition(className: string | undefined): boolean {
  return /(?:^|\s)(?:[\w-]+:)*(?:static|fixed|absolute|relative|sticky)(?=\s|$)/.test(className ?? "");
}

/** Remote posters are not loaded: nothing on an effect is fetched from another origin. */
function isLocal(src: string): boolean {
  return !!src && !/^(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/i.test(src.trim().replace(/[\t\n\r]/g, ""));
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
