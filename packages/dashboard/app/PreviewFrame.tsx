import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Override } from "./useInspect.ts";
import type { Selection, StoryEntry, StoryInfo } from "./api.ts";
import { Hint, PortalContainer, Select, Switch } from "./controls.tsx";
import { Columns2, SlidersHorizontal } from "lucide-react";
import { EffectEditor, type EffectDraft, type EffectLayers, type EffectStats } from "./EffectEditor.tsx";
import { LabBar, LayoutMarks, useLabReport, useLayoutLab } from "./LayoutLabPanel.tsx";
import { DEFAULT_DEVICE, DEVICES, deviceGroups, deviceName } from "./devices.ts";
import { useLocale, useT } from "./i18n.tsx";
import { CollapseIcon, DesktopIcon, ExpandIcon, InspectIcon, MoonIcon, PhoneIcon, ReduceMotionIcon, ReplayIcon, RotateIcon, SunIcon } from "./icons.tsx";

/** Device frame thickness around the screen, in CSS px before scaling. */
const BEZEL = 12;

/** Must match PREVIEW_PROTOCOL in server/preview.ts; a running preview server older than this page says so. */
export const PREVIEW_PROTOCOL = 14;

type SceneFrame = { mode: "live" | "still" | "poster"; time: number; progress: number };
const initialFrame: SceneFrame = { mode: "live", time: 0, progress: 0 };

interface ViewSettings {
  mode: "desktop" | "mobile";
  device: string;
  landscape: boolean;
  /** "fit" scales the device to the canvas; a number is a fixed percentage (100 = 1 CSS px per px). */
  zoom: "fit" | number;
  /** Desktop width: "fit" follows the canvas; otherwise a width in px. */
  desktop: string;
}

/** Desktop widths. Desktop is not a canvas: the page fills the height, and a width wider than the pane
 * is scaled down so the whole width stays visible. */
const DESKTOP_WIDTHS = [
  { width: 360, label: "360" },
  { width: 768, label: "768" },
  { width: 1280, label: "1280" },
  { width: 1440, label: "1440" },
];

const ZOOM_STEPS = [25, 50, 67, 75, 90, 100, 125, 150, 200];

// Per-viewer convenience only: the last device survives reloads in this browser.
const VIEW_KEY = "pottery.preview.view";
function loadView(): ViewSettings {
  const fallback: ViewSettings = { mode: "desktop", device: DEFAULT_DEVICE, landscape: false, zoom: "fit", desktop: "fit" };
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null") as Partial<ViewSettings> | null;
    if (!saved) return fallback;
    return { ...fallback, ...saved, device: DEVICES.some((d) => d.id === saved.device) ? saved.device! : DEFAULT_DEVICE };
  } catch {
    return fallback;
  }
}

// The light/dark choice lasts the same way, so it holds across screens (each mounts its own preview) and
// reloads. Empty means "follow the system".
type Scheme = "" | "light" | "dark";
const SCHEME_KEY = "pottery.preview.scheme";
function loadScheme(): Scheme {
  try {
    const saved = localStorage.getItem(SCHEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "";
  } catch {
    return "";
  }
}

// Slow motion lasts the same way. Normal speed is not stored, so going back to it leaves nothing behind.
export const SPEEDS = [1, 0.5, 0.25, 0.1];
const SPEED_KEY = "pottery.preview.speed";
function loadSpeed(): number {
  try {
    const saved = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}

// Reduced motion as well. Off follows the system, like an empty scheme: the preview's own
// prefers-reduced-motion still applies.
const MOTION_KEY = "pottery.preview.motion";
function loadReduceMotion(): boolean {
  try {
    return localStorage.getItem(MOTION_KEY) === "reduce";
  } catch {
    return false;
  }
}

export interface PreviewFrameProps {
  /** Reuse the editor column for layer controls when the Props tab is visible. */
  effectsPanel?: HTMLElement | null;
  previewUrl: string;
  stories: StoryEntry[];
  story: string;
  onStoryChange?: (id: string) => void;
  /** Show the story picker in the toolbar (the token screen has no story list of its own). */
  showPicker?: boolean;
  /** Stylesheet with edited token values, applied on top of the built CSS. */
  css?: string;
  /** Enabled by token editors only. A history preview may supply CSS for a past revision. */
  compareThemes?: boolean;
  /** Edited story args. */
  args?: Record<string, unknown>;
  onStoryInfo?: (info: StoryInfo) => void;
  /** Inspect mode: shows the toolbar toggle when a handler is given. */
  inspecting?: boolean;
  onInspectingChange?: (on: boolean) => void;
  selectedSrc?: string | null;
  onSelect?: (selection: Selection | null) => void;
  /** The selected usage re-rendered (hot update, live edit): fresh prop values. */
  onSelectionProps?: (selection: Selection) => void;
  /** Live prop edits for one usage. `saved` drops them without restoring, because the source now matches. */
  override?: Override | null;
  onInspectError?: (message: string) => void;
  /** Counts replay requests from the screen (the theme screen's motion section): each new value remounts the story. */
  replay?: number;
}

// Each document needs the latest settings on ready. Replaying a render or args in the
// other document would remount its story and lose local state such as an open popup.
function useFrameMessages(
  frame: RefObject<HTMLIFrameElement | null>, previewOrigin: string, ready: number, scheme: Scheme,
  { story, args, css, speed, reduceMotion }: Pick<PreviewFrameProps, "story" | "args" | "css"> & { speed: number; reduceMotion: boolean },
) {
  const sent = useRef(new Map<string, string>());
  useLayoutEffect(() => { sent.current.clear(); }, [ready]);
  const post = (msg: { type: string; [field: string]: unknown }, key: string = msg.type) => {
    const json = JSON.stringify(msg);
    if (sent.current.get(key) === json) return;
    sent.current.set(key, json);
    frame.current?.contentWindow?.postMessage(msg, previewOrigin);
  };
  useEffect(() => {
    if (ready) post({ type: "pottery:mode", colorScheme: scheme || undefined });
  }, [ready, scheme]);
  useEffect(() => {
    if (ready && story) {
      post({ type: "pottery:render", id: story });
      sent.current.delete("pottery:args");
    }
  }, [ready, story]);
  useEffect(() => {
    if (ready && args) post({ type: "pottery:args", args });
  }, [ready, story, args]);
  useEffect(() => {
    if (ready) post({ type: "pottery:css", css: css ?? "" });
  }, [ready, css]);
  useEffect(() => {
    if (ready) post({ type: "pottery:playback-rate", rate: speed });
  }, [ready, speed]);
  useEffect(() => {
    if (ready) post({ type: "pottery:reduced-motion", on: reduceMotion });
  }, [ready, reduceMotion]);
  return post;
}

/**
 * Memoized: screens re-render on every keystroke and edit (a search box, a colour drag, a toast), and
 * none of that reaches the preview unless one of these props changes. Handlers are read through a ref,
 * so a screen that passes a new function each render does not re-subscribe the message listener.
 */
export const PreviewFrame = memo(function PreviewFrame({
  effectsPanel,
  previewUrl,
  stories,
  story,
  onStoryChange,
  showPicker,
  css,
  compareThemes = false,
  args,
  onStoryInfo,
  inspecting = false,
  onInspectingChange,
  selectedSrc = null,
  onSelect,
  onSelectionProps,
  override,
  onInspectError,
  replay = 0,
}: PreviewFrameProps) {
  const t = useT().preview;
  const frame = useRef<HTMLIFrameElement>(null);
  const darkFrame = useRef<HTMLIFrameElement>(null);
  const positionRequest = useRef(0);
  const pendingPosition = useRef<number | null>(null);
  const [comparison, setComparison] = useState<"modes" | "themes" | "states" | "effects">();
  const [otherId, setOtherId] = useState("");
  const canCompare = !inspecting && !selectedSrc;
  const modes = canCompare && comparison === "modes";
  const themes = canCompare && comparison === "themes" && compareThemes && !!css;
  const primary = stories.find(s => s.id === story);
  const states = stories.filter(s => s.id !== story && s.file === primary?.file && s.title === primary.title);
  const other = states.find(s => s.id === otherId) ?? states[0];
  const comparingStates = canCompare && comparison === "states" && !!other;
  const secondStory = comparingStates ? other.id : story;
  const comparingEffects = canCompare && comparison === "effects";
  const comparing = modes || themes || comparingStates || comparingEffects;
  const [darkAttempt, setDarkAttempt] = useState(0);
  const [darkUnavailable, setDarkUnavailable] = useState(false);
  const darkAcknowledged = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [scheme, setScheme] = useState<Scheme>(loadScheme);
  const [view, setView] = useState(loadView);
  const [speed, setSpeed] = useState(loadSpeed);
  const [reduceMotion, setReduceMotion] = useState(loadReduceMotion);
  const [replays, setReplays] = useState(0);
  // 전체 화면: the browser's fullscreen for the preview; `expanded` is the window-filling fallback when
  // fullscreen is refused (for example inside a frame without allowfullscreen).
  const root = useRef<HTMLDivElement>(null);
  const toolsId = useId();
  const toolsToggle = useRef<HTMLButtonElement>(null);
  const fullToggle = useRef<HTMLButtonElement>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const pendingFullscreen = useRef<number | null>(null);
  useEffect(() => {
    const cancel = () => {
      if (pendingFullscreen.current !== null) window.clearTimeout(pendingFullscreen.current);
      pendingFullscreen.current = null;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) cancel();
    };
    const onChange = () => {
      const on = !!root.current && document.fullscreenElement === root.current;
      setFullscreen(on);
      if (on) {
        cancel();
        setExpanded(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
      cancel();
    };
  }, []);
  const big = fullscreen || expanded;
  // Picking an element opens its editing panel, which fullscreen would hide: leave fullscreen first.
  useEffect(() => {
    if (fullscreen && inspecting && selectedSrc) void document.exitFullscreen();
    if (expanded && selectedSrc && window.innerWidth <= 1060) setExpanded(false);
  }, [selectedSrc]);
  const toggleFullscreen = () => {
    setToolsOpen(false);
    if (fullscreen) void document.exitFullscreen();
    else if (expanded) setExpanded(false);
    else if (root.current?.requestFullscreen) {
      const el = root.current;
      const fallback = () => {
        // Ignore a late rejection after entry, Escape, or a newer attempt.
        if (pendingFullscreen.current !== id) return;
        pendingFullscreen.current = null;
        if (document.fullscreenElement !== el && el.isConnected) setExpanded(true);
      };
      // Some embedded browsers neither grant nor refuse. Run the fallback at most once.
      const id = window.setTimeout(fallback, 1000);
      pendingFullscreen.current = id;
      try { el.requestFullscreen().catch(fallback); } catch { fallback(); }
    } else setExpanded(true);
  };
  const [available, setAvailable] = useState({ width: 0, height: 0 });
  // Counts ready signals: the iframe reloads on some hot updates and then needs every setting again.
  const [ready, setReady] = useState(0);
  const [darkReady, setDarkReady] = useState(0);
  const [staleServer, setStaleServer] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const previewOrigin = new URL(previewUrl).origin;
  // The iframe loads once; later story, token and mode changes travel by postMessage.
  // lang: stories show sample text in the dashboard's language, read when they load, so a language switch
  // reloads the page; the ready signal then sends the current story and every setting again.
  const { locale: appLocale } = useLocale();
  const { lab, setLab, compactCss, busy: labBusy, failed: labFailed } = useLayoutLab(story, !!css);
  const locale = lab?.lang ?? appLocale;
  const activeScheme = lab?.scheme ?? scheme;
  const [issueIndex, setIssueIndex] = useState(0);
  const [guides, setGuides] = useState(false);
  useEffect(() => setIssueIndex(0), [story, secondStory, lab, comparison]);
  const [frameLoad, setFrameLoad] = useState({ id: story, attempt: 0 });
  const src = `${previewUrl}?story=${encodeURIComponent(frameLoad.id)}&lang=${locale}`;
  const [unavailable, setUnavailable] = useState(false);
  useLayoutEffect(() => {
    darkAcknowledged.current = false;
    setDarkUnavailable(false);
    if (!comparing) { setDarkReady(0); return; }
    if (!story) return;
    const timer = window.setTimeout(() => {
      if (!darkAcknowledged.current) setDarkUnavailable(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [comparing, secondStory, previewUrl, locale, darkAttempt, darkReady]);
  const acknowledged = useRef(false);
  const retried = useRef(false);
  const reload = () => {
    setUnavailable(false);
    setReady(0);
    setFrameLoad(previous => ({ id: story, attempt: previous.attempt + 1 }));
  };
  useLayoutEffect(() => { retried.current = false; }, [story, locale, previewUrl]);
  // A preview server restart or failed dynamic import can leave a live but empty iframe.
  // Retry the latest selection once. A responsive preview keeps its DOM and local edits.
  useLayoutEffect(() => {
    acknowledged.current = false;
    setUnavailable(false);
  }, [story, src, frameLoad.attempt]);
  useLayoutEffect(() => {
    if (!story) return;
    const timeout = window.setTimeout(() => {
      if (acknowledged.current) return;
      if (retried.current) setUnavailable(true);
      else {
        retried.current = true;
        reload();
      }
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [story, src, frameLoad.attempt, ready]);
  const hasEdits = !!css;
  useEffect(() => {
    if (!hasEdits) setShowOriginal(false);
    if (!hasEdits || !compareThemes) setComparison(previous => previous === "themes" ? undefined : previous);
  }, [hasEdits, compareThemes]);

  const [effectsStory, setEffectsStory] = useState<string>();
  const [effectLayers, setEffectLayers] = useState<EffectLayers>({ layers: [], tokens: [] });
  const [effectDraft, setEffectDraft] = useState<EffectDraft>({});
  const [effectStats, setEffectStats] = useState<EffectStats[]>([]);
  const [sceneFrame, setSceneFrame] = useState<SceneFrame>();
  const [sample, setSample] = useState<SceneFrame>();
  useLayoutEffect(() => {
    setEffectsStory(undefined);
    setEffectLayers({ layers: [], tokens: [] });
    setEffectStats([]);
    setEffectDraft({});
    setComparison(c => c === "effects" ? undefined : c);
    setSceneFrame(undefined);
    setSample(undefined);
  }, [story]);
  const handlers = useRef({ onStoryInfo, onSelect, onSelectionProps, onInspectError });
  useLayoutEffect(() => {
    handlers.current = { onStoryInfo, onSelect, onSelectionProps, onInspectError };
  });

  useLayoutEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== previewOrigin) return;
      const data = e.data as { type?: string; selection?: Selection | null; message?: string } & StoryInfo;
      // Only the primary frame owns the editor. Restore the second preview after a hot reload.
      const other = darkFrame.current?.contentWindow;
      if (other && e.source === other) {
        if (data?.type === "pottery:ready") setDarkReady((n) => n + 1);
        if (data?.type === "pottery:story" && data.id === secondStory) {
          darkAcknowledged.current = true;
          setDarkUnavailable(false);
        }
        if (data?.type === "pottery:zoom-wheel") {
          const d = e.data as { deltaY: number; x: number; y: number };
          const r = frame.current?.getBoundingClientRect();
          if (r) zoomAtRef.current(Math.exp(-d.deltaY * 0.0015), r.left + d.x * scaleRef.current, r.top + d.y * scaleRef.current);
        }
        return;
      }
      if (e.source && e.source !== frame.current?.contentWindow) return;
      if (e.source && data?.id === story) {
        if (data.type === "pottery:position" && comparingStates && pendingPosition.current !== null &&
            e.data.request === pendingPosition.current && Number.isFinite(e.data.progress)) {
          pendingPosition.current = null;
          other?.postMessage({ type: "pottery:apply-position", id: secondStory,
            progress: Math.min(1, Math.max(0, e.data.progress)) }, previewOrigin);
        }
        if (data.type === "pottery:effects") setEffectsStory(e.data.active ? story : undefined);
        if (data.type === "pottery:effect-layers" && Array.isArray(e.data.layers) && Array.isArray(e.data.tokens)) {
          setEffectLayers({ layers: e.data.layers, tokens: e.data.tokens });
        }
        if (data.type === "pottery:effect-stats" && Array.isArray(e.data.summary)) setEffectStats(e.data.summary);
        if (data.type === "pottery:sample" && Number.isFinite(e.data.time) && Number.isFinite(e.data.progress)) {
          setSample({ mode: "live", time: e.data.time, progress: e.data.progress });
        }
        if (data.type === "pottery:paused" && Number.isFinite(e.data.time) && Number.isFinite(e.data.progress)) {
          setSceneFrame({ mode: "still", time: e.data.time, progress: e.data.progress });
        }
      }
      const on = handlers.current;
      if (data?.type === "pottery:ready") {
        acknowledged.current = false;
        setReady((n) => n + 1);
        setStaleServer((data as { protocol?: number }).protocol !== PREVIEW_PROTOCOL);
      }
      if (data?.type === "pottery:story" && data.id === story) {
        acknowledged.current = true;
        retried.current = false;
        setUnavailable(false);
        on.onStoryInfo?.({ id: data.id, hasRender: data.hasRender, editableStory: data.editableStory, args: data.args, flowSteps: data.flowSteps ?? 0 });
      }
      if (data?.type === "pottery:selected") on.onSelect?.(data.selection ?? null);
      if (data?.type === "pottery:selection-props" && data.selection) on.onSelectionProps?.(data.selection);
      if (data?.type === "pottery:inspect-error" && data.message) on.onInspectError?.(data.message);
      // Ctrl/⌘ + wheel or a pinch over the page itself: the page reports it in its own coordinates.
      if (data?.type === "pottery:zoom-wheel") {
        const d = e.data as { deltaY: number; x: number; y: number };
        const r = frame.current?.getBoundingClientRect();
        const s = scaleRef.current;
        zoomAtRef.current(Math.exp(-d.deltaY * 0.0015), r ? r.left + d.x * s : undefined, r ? r.top + d.y * s : undefined);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      pendingPosition.current = null;
      window.removeEventListener("message", onMessage);
    };
  }, [previewOrigin, story, secondStory, comparingStates]);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setAvailable({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Changing device, mode or 크게 보기 resizes the frame; measure now instead of waiting for the observer.
  useLayoutEffect(() => {
    const el = wrap.current;
    if (el) setAvailable({ width: el.clientWidth, height: el.clientHeight });
  }, [view, expanded, fullscreen, selectedSrc, comparing]);

  const settings = { story, args, css: compactCss ?? (showOriginal ? "" : css), speed, reduceMotion };
  const firstReport = useLabReport(frame, previewOrigin, ready, story, lab);
  const secondReport = useLabReport(darkFrame, previewOrigin, darkReady, secondStory, comparing ? lab : undefined);
  const panes = [{
    label: comparingEffects ? t.effects.edited : comparingStates ? (primary?.name ?? "") : themes ? t.savedTheme : t.lightPreview, report: firstReport,
  }];
  if (comparing) panes.push({
    label: comparingEffects ? t.effects.original : comparingStates ? (other?.name ?? "") : themes ? t.editedTheme : t.darkPreview, report: secondReport,
  });
  const post = useFrameMessages(frame, previewOrigin, ready, modes ? "light" : activeScheme, themes ? { ...settings, css: "" } : settings);
  useFrameMessages(darkFrame, previewOrigin, darkReady, modes ? "dark" : activeScheme,
    comparingStates ? { ...settings, story: secondStory, args: undefined } : themes ? { ...settings, css } : settings);
  // A replay is an action, not a setting: a reloaded page (which draws the story fresh anyway) does not
  // get the last one again.
  const fx = t.effects;
  const dock = !big && effectsPanel;
  const current = sceneFrame && sceneFrame.mode !== "live" ? sceneFrame : sample ?? sceneFrame ?? initialFrame;
  const forced = effectStats.some(stat => stat.reason === "forced-colors");
  const noRenderer = effectStats.length > 0 && effectStats.every(stat => stat.state === "unavailable" || stat.reason === "forced-colors");
  const controls = <EffectEditor key={story} target={story.split("/").pop()?.split(".stories.")[0]} {...effectLayers} docked={!!dock} values={effectDraft} stats={effectStats} change={setEffectDraft}
    comparing={comparingEffects} compare={!canCompare ? undefined : () => {
      if (!comparingEffects && current.mode === "live") {
        frame.current?.contentWindow?.postMessage({ type: "pottery:effects", id: story, mode: "pause" }, previewOrigin);
      }
      setComparison(comparingEffects ? undefined : "effects");
    }} />;
  useEffect(() => {
    if (!sceneFrame || !story || effectsStory !== story) return;
    const message = { type: "pottery:effects", ...sceneFrame };
    frame.current?.contentWindow?.postMessage({ ...message, id: story }, previewOrigin);
    if (comparing) darkFrame.current?.contentWindow?.postMessage({ ...message, id: secondStory }, previewOrigin);
  }, [sceneFrame, story, effectsStory, secondStory, comparing, previewOrigin, ready, darkReady]);
  useEffect(() => {
    if (!story || effectsStory !== story) return;
    const edit = { type: "pottery:tune", id: story, values: effectDraft };
    frame.current?.contentWindow?.postMessage(edit, previewOrigin);
    // Theme and appearance comparisons share edits. A second story owns its
    // own controls, and the settings comparison keeps the original untouched.
    if (comparing) darkFrame.current?.contentWindow?.postMessage({
      ...edit, id: secondStory, values: comparingEffects || comparingStates ? {} : effectDraft,
    }, previewOrigin);
  }, [story, secondStory, effectsStory, effectDraft, comparing, comparingEffects, comparingStates, previewOrigin, ready, darkReady]);
  const replayCount = replays + replay;
  const replayed = useRef(replayCount);
  useEffect(() => {
    if (replayCount === replayed.current) return;
    replayed.current = replayCount;
    if (ready) frame.current?.contentWindow?.postMessage({ type: "pottery:replay" }, previewOrigin);
    if (darkReady) darkFrame.current?.contentWindow?.postMessage({ type: "pottery:replay" }, previewOrigin);
  }, [ready, darkReady, replayCount]);
  useEffect(() => {
    // Screens without inspect can still point at a usage (the changes screen highlights what changed).
    if (ready && (onInspectingChange || selectedSrc)) post({ type: "pottery:inspect", on: inspecting, select: selectedSrc });
  }, [ready, inspecting, selectedSrc]);
  useEffect(() => {
    if (!ready || !override) return;
    // One key for both kinds: an override sent again after a clear is not a repeat.
    post(override.saved ? { type: "pottery:override-clear", src: override.src } : { type: "pottery:override", src: override.src, props: override.props }, "override");
  }, [ready, override]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify(view));
    } catch {
      // Storage may be blocked; the setting then lasts for this session only.
    }
  }, [view]);
  useEffect(() => {
    try {
      if (scheme) localStorage.setItem(SCHEME_KEY, scheme);
      else localStorage.removeItem(SCHEME_KEY);
    } catch {
      // As above: without storage the choice lasts until the screen changes.
    }
  }, [scheme]);
  useEffect(() => {
    try {
      if (speed !== 1) localStorage.setItem(SPEED_KEY, String(speed));
      else localStorage.removeItem(SPEED_KEY);
    } catch {
      // As above.
    }
  }, [speed]);
  useEffect(() => {
    try {
      if (reduceMotion) localStorage.setItem(MOTION_KEY, "reduce");
      else localStorage.removeItem(MOTION_KEY);
    } catch {
      // As above.
    }
  }, [reduceMotion]);
  useLayoutEffect(() => {
    if (!expanded) return;
    // Native fullscreen excludes covered controls from the tab order. Mirror that behavior
    // in an embedded dashboard while preserving the visible editor for desktop inspection.
    const narrow = window.matchMedia("(max-width: 1060px)");
    const restore = new Set<HTMLElement>();
    const release = () => {
      for (const el of restore) el.inert = false;
      restore.clear();
    };
    const sync = () => {
      release();
      for (let el = root.current as HTMLElement | null; el?.parentElement && el.parentElement !== document.body; el = el.parentElement) {
        for (const other of el.parentElement.children) {
          if (!(other instanceof HTMLElement) || other === el || other.inert) continue;
          if (selectedSrc && !narrow.matches && other.classList.contains("editor")) continue;
          other.inert = true;
          restore.add(other);
        }
      }
      if (document.activeElement === document.body) fullToggle.current?.focus();
    };
    sync();
    narrow.addEventListener("change", sync);
    const dismiss = () => {
      setExpanded(false);
      fullToggle.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing && !e.repeat) dismiss();
    };
    const onEscape = (e: MessageEvent) => {
      if (e.origin !== previewOrigin || !e.source || e.data?.type !== "pottery:escape") return;
      if ((e.source === frame.current?.contentWindow && e.data.id === story) ||
        (e.source === darkFrame.current?.contentWindow && e.data.id === secondStory)) dismiss();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onEscape);
    return () => {
      release();
      narrow.removeEventListener("change", sync);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onEscape);
    };
  }, [expanded, selectedSrc, story, secondStory, previewOrigin]);

  const prefersDark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = (activeScheme || (prefersDark ? "dark" : "light")) === "dark";

  const device = DEVICES.find((d) => d.id === view.device) ?? DEVICES[0];
  const mobile = !lab && view.mode === "mobile";
  // Both modes are a canvas. Mobile shows a device at its real CSS size in a frame; desktop's "device" is
  // the canvas itself (no frame), so 맞춤 is 100% and zooming magnifies or shrinks the page.
  // Desktop: a chosen width (an old "1440x900" setting reads as 1440), scaled down only when wider than the pane.
  const deskWidth = lab?.width ?? (mobile ? undefined : parseInt(view.desktop ?? "", 10) || undefined);
  const widthScale = deskWidth && available.width > 64 && deskWidth > available.width ? available.width / deskWidth : 1;
  const deskScale = lab && available.height > 64 ? Math.min(widthScale, available.height / lab.height) : widthScale;
  // Mobile is a canvas: the device keeps its real CSS size and is scaled to fit, zoomed and moved.
  const screen = view.landscape ? (device.landscape ?? { width: device.height, height: device.width }) : { width: device.width, height: device.height };
  const fitScale =
    mobile && available.width > 64 && available.height > 64
      ? Math.min(1, (available.width - 32) / (screen.width + BEZEL * 2), (available.height - 32) / (screen.height + BEZEL * 2))
      : 1;
  const zoom = view.zoom ?? "fit";
  const setZoom = (z: "fit" | number) => setView((v) => ({ ...v, zoom: z }));
  const scale = zoom === "fit" ? fitScale : zoom / 100;
  const percent = Math.round(scale * 100);
  const scaleNow = useRef(scale);
  scaleNow.current = scale;
  // Step from the latest scale, so quick repeated clicks each move one step.
  const stepZoom = (dir: 1 | -1) => {
    const now = Math.round(scaleNow.current * 100);
    const next = dir > 0 ? ZOOM_STEPS.find((z) => z > now) : [...ZOOM_STEPS].reverse().find((z) => z < now);
    if (next) {
      scaleNow.current = next / 100;
      setZoom(next);
    }
  };

  // The mobile canvas works like a design tool: the device sits at the canvas centre plus an offset.
  // Dragging the canvas or the device bezel (or anything with Space held) moves it, a plain wheel over
  // the canvas moves it, and Ctrl/⌘ + wheel or a pinch zooms around the pointer.
  const canvas = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const panRef = useRef(pan);
  panRef.current = pan;
  // A new device or orientation puts the device back in the middle (going back to 맞춤 does so too, where it is chosen).
  useEffect(() => setPan({ x: 0, y: 0 }), [view.device, view.landscape, view.mode, view.desktop]);

  const mobileRef = useRef(mobile);
  mobileRef.current = mobile;
  const zoomAt = (factor: number, clientX?: number, clientY?: number) => {
    const el = wrap.current;
    if (!el || !mobileRef.current) return;
    const now = scaleRef.current;
    const next = Math.min(2, Math.max(0.25, now * factor));
    if (Math.abs(next - now) < 0.001) return;
    const r = el.getBoundingClientRect();
    // Keep the point under the pointer still: offsets are measured from the canvas centre.
    const qx = (clientX ?? r.left + r.width / 2) - (r.left + r.width / 2);
    const qy = (clientY ?? r.top + r.height / 2) - (r.top + r.height / 2);
    const ratio = next / now;
    const p = panRef.current;
    setPan({ x: qx - (qx - p.x) * ratio, y: qy - (qy - p.y) * ratio });
    setZoomRef.current(Math.round(next * 1000) / 10);
  };
  const zoomAtRef = useRef(zoomAt);
  zoomAtRef.current = zoomAt;
  const setZoomRef = useRef(setZoom);
  setZoomRef.current = setZoom;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!mobileRef.current) {
        // Desktop is no canvas: wheels scroll as usual, but Ctrl+wheel must not zoom the whole dashboard.
        if (e.ctrlKey || e.metaKey) e.preventDefault();
        return;
      }
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAtRef.current(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
      else {
        // Shift + wheel moves sideways on mice that only scroll vertically.
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
        const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
        setPan((p) => ({ x: p.x - dx, y: p.y - dy }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const [spaceHeld, setSpaceHeld] = useState(false);
  const [panning, setPanning] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Space belongs to focused controls, including switches, buttons and open listboxes.
      if (e.code !== "Space" || e.defaultPrevented || !mobileRef.current || e.target !== document.body) return;
      e.preventDefault();
      setSpaceHeld(true);
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setSpaceHeld(false);
    const blur = () => setSpaceHeld(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);
  const startPan = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!el || !mobile || (e.button !== 0 && e.button !== 1)) return;
    // Anything but the page itself: the canvas, the slot, the bezel, the hinge line, the Space shield.
    const t = e.target as HTMLElement;
    const grabbable = t === el || t.classList.contains("device-slot") || t.classList.contains("device") || t.classList.contains("crease") || t.classList.contains("pan-shield");
    if (!grabbable && e.button !== 1) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, pan: panRef.current };
    setPanning(true);
    const move = (m: PointerEvent) => setPan({ x: start.pan.x + (m.clientX - start.x), y: start.pan.y + (m.clientY - start.y) });
    const end = () => {
      setPanning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const groups = useMemo(() => {
    const out = new Map<string, StoryEntry[]>();
    for (const s of stories) out.set(s.title, [...(out.get(s.title) ?? []), s]);
    return out;
  }, [stories]);

  return (
    // While a usage is selected, 크게 보기 leaves the editor panel visible so its props stay editable.
    <PortalContainer.Provider value={big ? root.current : null}>
    <div ref={root} className={`preview${expanded ? " expanded" : ""}${expanded && selectedSrc ? " beside-editor" : ""}`}>
      <div className="toolbar" onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || !toolsOpen || !toolsToggle.current?.offsetWidth) return;
        event.preventDefault();
        event.stopPropagation();
        setToolsOpen(false);
        toolsToggle.current.focus();
      }}>
        <div className="toolbar-side">
          {onInspectingChange && (
            <Hint content={inspecting ? t.inspectOff : t.inspectOn} side="bottom">
              <button className={`inspect-toggle${inspecting ? " on" : ""}`} aria-pressed={inspecting} aria-label={t.inspect} onClick={() => onInspectingChange(!inspecting)}>
                <InspectIcon />
                <span>{t.inspect}</span>
              </button>
            </Hint>
          )}
          {showPicker && (
            <Select
              className="wide"
              label={t.story}
              value={story}
              onChange={(id) => onStoryChange?.(id)}
              groups={[...groups].map(([title, items]) => ({ label: title, options: items.map((s) => ({ label: `${title.split("/").pop()} · ${s.name}`, value: s.id })) }))}
            />
          )}
        </div>
        <div className="toolbar-center">
          {!modes && <Hint content={dark ? t.lightMode : t.darkMode} side="bottom">
            <button className="tool-button" aria-label={dark ? t.lightMode : t.darkMode} onClick={() => {
                // Picking what the system already shows goes back to following it, so a saved choice never pins the preview for good.
                const next = dark ? "light" : "dark";
                if (lab) setLab({ ...lab, scheme: next });
                else setScheme(next === (prefersDark ? "dark" : "light") ? "" : next);
              }}>
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
          </Hint>}
          {canCompare && (
            <Hint content={t.compareModes} side="bottom">
              <button type="button" className="tool-button" aria-label={t.compareModes} aria-pressed={modes} onClick={() => setComparison(modes ? undefined : "modes")}>
                <Columns2 size={18} aria-hidden />
              </button>
            </Hint>
          )}
          {canCompare && other && (
            <button type="button" className="tool-button state-compare" aria-pressed={comparingStates}
              onClick={() => setComparison(comparingStates ? undefined : "states")}>{t.compareStates}</button>
          )}
          {comparingStates && <button type="button" className="tool-button state-compare" disabled={!ready || !darkReady || darkUnavailable}
            aria-label={t.alignPosition} onClick={() => {
              pendingPosition.current = ++positionRequest.current;
              frame.current?.contentWindow?.postMessage({ type: "pottery:read-position", id: story, request: pendingPosition.current }, previewOrigin);
            }}>{t.alignPosition}</button>}
          {canCompare && hasEdits && compareThemes && (
            <button type="button" className="tool-button theme-compare" aria-pressed={themes}
              onClick={() => setComparison(themes ? undefined : "themes")}>{t.compareThemes}</button>
          )}
          <button type="button" ref={toolsToggle} className="tool-button preview-tools-toggle" title={t.tools}
            aria-label={t.tools} aria-expanded={toolsOpen} aria-controls={toolsId} onClick={() => setToolsOpen(!toolsOpen)}>
            <SlidersHorizontal size={18} aria-hidden />
          </button>
          <div className="preview-tools" id={toolsId} data-open={toolsOpen} onFocusCapture={() => setToolsOpen(true)}>
            <Hint content={reduceMotion ? t.reduceMotionOff : t.reduceMotionOn} side="bottom">
              <button className="tool-button" aria-label={t.reduceMotion} aria-pressed={reduceMotion} onClick={() => setReduceMotion(!reduceMotion)}>
                <ReduceMotionIcon />
              </button>
            </Hint>
            {/* "Slow it down before you call it done": a 150 ms transition is too quick to judge at full speed. */}
            <Select
              className={`speed-select${speed !== 1 ? " slowed" : ""}`}
              label={t.playbackSpeed}
              value={String(speed)}
              onChange={(v) => setSpeed(Number(v))}
              options={SPEEDS.map((r) => ({ label: t.speedOption(r), value: String(r) }))}
              valueLabel={(v) => t.speedValue(Number(v))}
            />
            <Hint content={t.replayHint} side="bottom">
              <button className="tool-button" aria-label={t.replay} onClick={() => setReplays((n) => n + 1)}>
                <ReplayIcon />
              </button>
            </Hint>
            <button type="button" className="tool-button lab-toggle" aria-pressed={!!lab} disabled={!story}
              onClick={() => setLab(lab ? undefined : {
                width: 320, height: 640, large: true, rtl: false, lang: appLocale, compact: false,
                scheme: dark ? "dark" : "light",
              })}>{t.lab.name}</button>
            {!lab && <div className="mode-switch" role="group" aria-label={t.viewport}>
              <Hint content={t.desktop} side="bottom">
                <button aria-label={t.desktop} aria-pressed={!mobile} onClick={() => setView({ ...view, mode: "desktop" })}>
                  <DesktopIcon />
                </button>
              </Hint>
              <Hint content={t.mobile} side="bottom">
                <button aria-label={t.mobile} aria-pressed={mobile} onClick={() => setView({ ...view, mode: "mobile" })}>
                  <PhoneIcon />
                </button>
              </Hint>
            </div>}
            {!lab && !mobile && (
              <Select
                className="device-select"
                label={t.screenWidth}
                value={deskWidth ? String(deskWidth) : "fit"}
                onChange={(id) => setView({ ...view, desktop: id })}
                options={[{ label: t.fitOption, value: "fit" }, ...DESKTOP_WIDTHS.map((d) => ({ label: d.label, value: String(d.width) }))]}
                valueLabel={(id) => (id === "fit" ? t.fitWidth : t.widthValue(id, deskScale < 1 ? Math.round(deskScale * 100) : undefined))}
              />
            )}
            {mobile && (
              <>
                <Select
                  className="device-select"
                  label={t.device}
                  value={device.id}
                  onChange={(id) => setView({ ...view, device: id })}
                  groups={deviceGroups()}
                  valueLabel={(id) => {
                    const d = DEVICES.find((x) => x.id === id);
                    return d ? deviceName(d) : id;
                  }}
                />
                <Hint content={view.landscape ? t.rotatePortrait : t.rotateLandscape} side="bottom">
                  <button className="tool-button" aria-label={t.rotate} aria-pressed={view.landscape} onClick={() => setView({ ...view, landscape: !view.landscape })}>
                    <RotateIcon />
                  </button>
                </Hint>
              </>
            )}
          </div>
          <Hint content={big ? t.exitFullscreenHint : t.fullscreen} side="bottom">
            <button ref={fullToggle} type="button" className="tool-button" aria-label={big ? t.exitFullscreen : t.fullscreen} aria-pressed={big} onClick={toggleFullscreen}>
              {big ? <CollapseIcon /> : <ExpandIcon />}
            </button>
          </Hint>
        </div>
        <div className="toolbar-side end">
          {hasEdits && !themes && (
            <label className="compare">
              <Switch checked={showOriginal} onChange={setShowOriginal} label={t.showOriginal} />
              {t.showOriginal}
            </label>
          )}
        </div>
      </div>
      {story && effectsStory === story && (
        <div className="layout-lab effect-controls" role="group" aria-label={fx.name}>
          {noRenderer ? <span role="status">{forced ? fx.contrast : fx.unavailable}</span> : <div className="lab-controls">
            <button type="button" onClick={() => current.mode === "live"
              ? frame.current?.contentWindow?.postMessage({ type: "pottery:effects", id: story, mode: "pause" }, previewOrigin)
              : setSceneFrame({ ...current, mode: "live" })}>{current.mode === "live" ? fx.pause : fx.play}</button>
            <button type="button" onClick={() => setSceneFrame({ ...initialFrame })}>{fx.reset}</button>
            <button type="button" aria-pressed={current.mode === "poster"}
              onClick={() => setSceneFrame({ ...current, mode: current.mode === "poster" ? "still" : "poster" })}>{fx.poster}</button>
            <span className="effect-mode">{fx[current.mode]}</span>
            <label>{fx.time}
              <input type="range" min={0} max={Math.max(10000, Math.ceil(current.time))} step={1}
                value={Math.round(current.time)} aria-label={fx.time} aria-valuetext={`${(current.time / 1000).toFixed(2)} s`}
                onChange={e => setSceneFrame({ ...current, mode: "still", time: e.target.valueAsNumber })} />
              <span>{(current.time / 1000).toFixed(2)} s</span>
            </label>
            <label>{fx.position}
              <input type="range" min={0} max={100} value={Math.round(current.progress * 100)} aria-label={fx.position}
                onChange={e => setSceneFrame({ ...current, mode: "still", progress: e.target.valueAsNumber / 100 })} />
              <span>{Math.round(current.progress * 100)}%</span>
            </label>
          </div>}
          {dock ? createPortal(controls, dock) : controls}
        </div>
      )}
      {lab && <LabBar lab={lab} story={story} change={setLab} hasEdits={hasEdits}
        busy={labBusy} failed={labFailed || unavailable || staleServer || (comparing && darkUnavailable)}
        reports={panes} active={issueIndex} choose={setIssueIndex} guides={guides} toggleGuides={() => setGuides(!guides)}
        reveal={(pane, revision, index) => (pane ? darkFrame : frame).current?.contentWindow?.postMessage(
          { type: "pottery:reveal-issue", revision, index }, previewOrigin,
        )} />}
      <div ref={canvas} className={`frame-wrap${lab ? " checking" : ""}${comparing ? " compare-modes" : ""} ${mobile ? "mobile" : "desktop"}${!mobile && deskWidth ? " fixed-width" : ""}${hasEdits && !showOriginal ? " editing" : ""}`}>
        {(comparing ? [false, true] : [false]).map(secondary => {
          const label = comparingEffects ? (secondary ? fx.original : fx.edited) : comparingStates ? (secondary ? other.name : primary?.name) : themes ? (secondary ? t.editedTheme : t.savedTheme) : (secondary ? t.darkPreview : t.lightPreview);
          return (
            <div key={secondary ? "dark" : "primary"} className="preview-pane">
              {comparing && <div className="preview-mode">
                {comparingStates && secondary ? (
                  <Select label={t.compareStates} value={secondStory} onChange={setOtherId}
                    options={states.map(s => ({ label: s.name, value: s.id }))} />
                ) : label}
              </div>}
              <div
                ref={secondary ? undefined : wrap}
                className={`frame-scroll${spaceHeld ? " pan-ready" : ""}${panning ? " panning" : ""}`}
                onPointerDown={startPan}
                onDoubleClick={(e) => {
                  if (e.target !== e.currentTarget || !mobile) return;
                  setZoom("fit");
                  setPan({ x: 0, y: 0 });
                }}
              >
                <div
                  className="device-slot"
                  style={lab ? { width: lab.width * deskScale, height: lab.height * deskScale } : mobile ? { width: (screen.width + BEZEL * 2) * scale, height: (screen.height + BEZEL * 2) * scale, transform: `translate(${pan.x}px, ${pan.y}px)` } : undefined}
                >
                  <div
                    className={`device${!mobile && deskWidth ? " fixed" : ""}`}
                    style={
                      mobile
                        ? { width: screen.width + BEZEL * 2, height: screen.height + BEZEL * 2, padding: BEZEL, borderRadius: device.radius ? device.radius + BEZEL : 20, transform: `scale(${scale})` }
                        : { width: deskWidth ?? "100%", height: lab ? lab.height : deskScale < 1 ? `${100 / deskScale}%` : "100%", transform: deskScale < 1 ? `scale(${deskScale})` : undefined }
                    }
                  >
                    <iframe key={secondary ? darkAttempt : frameLoad.attempt} ref={secondary ? darkFrame : frame}
                      onLoad={event => event.currentTarget.contentWindow?.postMessage({ type: "pottery:connect" }, previewOrigin)}
                      title={comparing ? t.frameTitle + " · " + label : t.frameTitle} src={secondary ? previewUrl + "?lang=" + locale : src} style={mobile ? { width: screen.width, height: screen.height, borderRadius: device.radius } : undefined} />
                    {lab && !labBusy && !labFailed && <LayoutMarks guides={guides} reports={panes.map(p => p.report)} pane={secondary ? 1 : 0} active={issueIndex} />}
                    {mobile && device.fold && <span className={`crease${view.landscape ? " horizontal" : ""}`} aria-hidden />}
                    {(spaceHeld || panning) && <span className="pan-shield" aria-hidden />}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {mobile && (
          <div className="zoom-control" role="group" aria-label={t.zoom}>
            <span className="zoom-size">
              {screen.width} × {screen.height}
            </span>
            <button aria-label={t.zoomOut} disabled={percent <= ZOOM_STEPS[0]} onClick={() => stepZoom(-1)}>
              −
            </button>
            <Hint content={t.zoomHint(zoom === "fit")} side="top">
              <button className="zoom-value" aria-label={t.zoomButtonLabel(zoom === "fit", percent)} onClick={() => {
                  setZoom(zoom === "fit" ? 100 : "fit");
                  setPan({ x: 0, y: 0 });
                }}>
                {zoom === "fit" ? t.zoomFit(percent) : `${percent}%`}
              </button>
            </Hint>
            <button aria-label={t.zoomIn} disabled={percent >= ZOOM_STEPS[ZOOM_STEPS.length - 1]} onClick={() => stepZoom(1)}>
              +
            </button>
          </div>
        )}
      </div>
      {comparing && darkUnavailable && (
        <div className="notice warn stale-server" role="alert">
          {comparingEffects ? fx.original : comparingStates ? other.name : themes ? t.editedTheme : t.darkPreview} · {t.offline} <button className="link" onClick={() => { setDarkReady(0); setDarkAttempt(n => n + 1); }}>{t.retry}</button>
        </div>
      )}
      {unavailable && (
        <div className="notice warn stale-server" role="alert">
          {t.offline} <button className="link" onClick={reload}>{t.retry}</button>
        </div>
      )}
      {staleServer && (
        <p className="notice warn stale-server">
          {t.staleServerBefore}
          <code>pottery dev</code>
          {t.staleServerAfter}
        </p>
      )}
      {hasEdits && <p className="frame-note">{showOriginal && !themes ? t.showingOriginal : t.previewOnly}</p>}
    </div>
    </PortalContainer.Provider>
  );
});
