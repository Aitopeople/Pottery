import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PropValue, Selection, StoryEntry, StoryInfo } from "./api.ts";
import { Hint, PortalContainer, Select, Switch } from "./controls.tsx";
import { DEFAULT_DEVICE, DEVICES, deviceGroups } from "./devices.ts";
import { CollapseIcon, DesktopIcon, ExpandIcon, InspectIcon, MoonIcon, PhoneIcon, RotateIcon, SunIcon } from "./icons.tsx";

/** Device frame thickness around the screen, in CSS px before scaling. */
const BEZEL = 12;

interface ViewSettings {
  mode: "desktop" | "mobile";
  device: string;
  landscape: boolean;
  /** "fit" scales the device to the canvas; a number is a fixed percentage (100 = 1 CSS px per px). */
  zoom: "fit" | number;
}

const ZOOM_STEPS = [25, 50, 67, 75, 90, 100, 125, 150, 200];

// Per-viewer convenience only: the last device survives reloads in this browser.
const VIEW_KEY = "pottery.preview.view";
function loadView(): ViewSettings {
  const fallback: ViewSettings = { mode: "desktop", device: DEFAULT_DEVICE, landscape: false, zoom: "fit" };
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null") as Partial<ViewSettings> | null;
    if (!saved) return fallback;
    return { ...fallback, ...saved, device: DEVICES.some((d) => d.id === saved.device) ? saved.device! : DEFAULT_DEVICE };
  } catch {
    return fallback;
  }
}

export interface PreviewFrameProps {
  previewUrl: string;
  stories: StoryEntry[];
  story: string;
  onStoryChange?: (id: string) => void;
  /** Show the story picker in the toolbar (the token screen has no story list of its own). */
  showPicker?: boolean;
  /** Stylesheet with edited token values, applied on top of the built CSS. */
  css?: string;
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
  override?: { src: string; props: Record<string, PropValue | undefined>; saved?: boolean } | null;
  onInspectError?: (message: string) => void;
}

export function PreviewFrame({
  previewUrl,
  stories,
  story,
  onStoryChange,
  showPicker,
  css,
  args,
  onStoryInfo,
  inspecting = false,
  onInspectingChange,
  selectedSrc = null,
  onSelect,
  onSelectionProps,
  override,
  onInspectError,
}: PreviewFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [scheme, setScheme] = useState<"" | "light" | "dark">("");
  const [view, setView] = useState(loadView);
  // 전체 화면: the browser's fullscreen for the preview; `expanded` is the window-filling fallback when
  // fullscreen is refused (for example inside a frame without allowfullscreen).
  const root = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const onChange = () => {
      const on = !!root.current && document.fullscreenElement === root.current;
      setFullscreen(on);
      if (on) setExpanded(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const big = fullscreen || expanded;
  // Picking an element opens its editing panel, which fullscreen would hide: leave fullscreen first.
  useEffect(() => {
    if (fullscreen && inspecting && selectedSrc) void document.exitFullscreen();
  }, [selectedSrc]);
  const toggleFullscreen = () => {
    if (fullscreen) void document.exitFullscreen();
    else if (expanded) setExpanded(false);
    else if (root.current?.requestFullscreen) {
      const el = root.current;
      el.requestFullscreen().catch(() => setExpanded(true));
      // Some hosts (embedded browsers) neither grant nor refuse; fill the window instead after a moment.
      setTimeout(() => {
        if (document.fullscreenElement !== el) setExpanded(true);
      }, 1000);
    } else setExpanded(true);
  };
  const [available, setAvailable] = useState({ width: 0, height: 0 });
  // Counts ready signals: the iframe reloads on some hot updates and then needs every setting again.
  const [ready, setReady] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);
  const previewOrigin = new URL(previewUrl).origin;
  // The iframe loads once; later story, token and mode changes travel by postMessage.
  const [src] = useState(() => `${previewUrl}?story=${encodeURIComponent(story)}`);
  const hasEdits = !!css;

  const post = (msg: unknown) => frame.current?.contentWindow?.postMessage(msg, previewOrigin);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== previewOrigin) return;
      const data = e.data as { type?: string; selection?: Selection | null; message?: string } & StoryInfo;
      if (data?.type === "pottery:ready") setReady((n) => n + 1);
      if (data?.type === "pottery:story") onStoryInfo?.({ id: data.id, hasRender: data.hasRender, args: data.args });
      if (data?.type === "pottery:selected") onSelect?.(data.selection ?? null);
      if (data?.type === "pottery:selection-props" && data.selection) onSelectionProps?.(data.selection);
      if (data?.type === "pottery:inspect-error" && data.message) onInspectError?.(data.message);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [previewOrigin, onStoryInfo, onSelect, onSelectionProps, onInspectError]);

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
  }, [view, expanded, fullscreen, selectedSrc]);

  useEffect(() => {
    if (ready && story) post({ type: "pottery:render", id: story });
  }, [ready, story]);
  useEffect(() => {
    if (ready && args) post({ type: "pottery:args", args });
  }, [ready, args]);
  useEffect(() => {
    if (ready) post({ type: "pottery:css", css: showOriginal ? "" : (css ?? "") });
  }, [ready, css, showOriginal]);
  useEffect(() => {
    if (ready) post({ type: "pottery:mode", colorScheme: scheme || undefined });
  }, [ready, scheme]);
  useEffect(() => {
    // Screens without inspect can still point at a usage (the changes screen highlights what changed).
    if (ready && (onInspectingChange || selectedSrc)) post({ type: "pottery:inspect", on: inspecting, select: selectedSrc });
  }, [ready, inspecting, selectedSrc]);
  useEffect(() => {
    if (!ready || !override) return;
    post(override.saved ? { type: "pottery:override-clear", src: override.src } : { type: "pottery:override", src: override.src, props: override.props });
  }, [ready, override]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify(view));
    } catch {
      // Storage may be blocked; the setting then lasts for this session only.
    }
  }, [view]);
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const prefersDark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = (scheme || (prefersDark ? "dark" : "light")) === "dark";

  const device = DEVICES.find((d) => d.id === view.device) ?? DEVICES[0];
  const mobile = view.mode === "mobile";
  const screen = view.landscape ? (device.landscape ?? { width: device.height, height: device.width }) : { width: device.width, height: device.height };
  // The device keeps its real CSS size and is scaled down to fit the canvas.
  const fitScale =
    mobile && available.width > 64 && available.height > 64
      ? Math.min(1, (available.width - 32) / (screen.width + BEZEL * 2), (available.height - 32) / (screen.height + BEZEL * 2))
      : 1;
  const zoom = view.zoom ?? "fit";
  const scale = !mobile ? 1 : zoom === "fit" ? fitScale : zoom / 100;
  const percent = Math.round(scale * 100);
  // Step from the latest setting, so quick repeated clicks each move one step.
  const stepZoom = (dir: 1 | -1) =>
    setView((v) => {
      const now = v.zoom === "fit" || v.zoom === undefined ? Math.round(fitScale * 100) : v.zoom;
      const next = dir > 0 ? ZOOM_STEPS.find((z) => z > now) : [...ZOOM_STEPS].reverse().find((z) => z < now);
      return next ? { ...v, zoom: next } : v;
    });

  const groups = new Map<string, StoryEntry[]>();
  for (const s of stories) groups.set(s.title, [...(groups.get(s.title) ?? []), s]);

  return (
    // While a usage is selected, 크게 보기 leaves the editor panel visible so its props stay editable.
    <PortalContainer.Provider value={fullscreen ? root.current : null}>
    <div ref={root} className={`preview${expanded ? " expanded" : ""}${expanded && selectedSrc ? " beside-editor" : ""}`}>
      <div className="toolbar">
        <div className="toolbar-side">
          {onInspectingChange && (
            <Hint content={inspecting ? "요소 선택 끄기 (Esc로 선택 해제)" : "미리보기에서 요소를 골라 props를 바꾼다"} side="bottom">
              <button className={`inspect-toggle${inspecting ? " on" : ""}`} aria-pressed={inspecting} aria-label="요소 선택" onClick={() => onInspectingChange(!inspecting)}>
                <InspectIcon />
                <span>요소 선택</span>
              </button>
            </Hint>
          )}
          {showPicker && (
            <Select
              className="wide"
              label="예제"
              value={story}
              onChange={(id) => onStoryChange?.(id)}
              groups={[...groups].map(([title, items]) => ({ label: title, options: items.map((s) => ({ label: `${title.split("/").pop()} · ${s.name}`, value: s.id })) }))}
            />
          )}
        </div>
        <div className="toolbar-center">
          <Hint content={dark ? "라이트 모드로 보기" : "다크 모드로 보기"} side="bottom">
            <button className="tool-button" aria-label={dark ? "라이트 모드로 보기" : "다크 모드로 보기"} onClick={() => setScheme(dark ? "light" : "dark")}>
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
          </Hint>
          <div className="mode-switch" role="group" aria-label="미리보기 화면">
            <Hint content="데스크톱" side="bottom">
              <button aria-label="데스크톱" aria-pressed={!mobile} onClick={() => setView({ ...view, mode: "desktop" })}>
                <DesktopIcon />
              </button>
            </Hint>
            <Hint content="모바일 기기" side="bottom">
              <button aria-label="모바일 기기" aria-pressed={mobile} onClick={() => setView({ ...view, mode: "mobile" })}>
                <PhoneIcon />
              </button>
            </Hint>
          </div>
          {mobile && (
            <>
              <Select
                className="device-select"
                label="기기"
                value={device.id}
                onChange={(id) => setView({ ...view, device: id })}
                groups={deviceGroups()}
                valueLabel={(id) => DEVICES.find((d) => d.id === id)?.name ?? id}
              />
              <Hint content={view.landscape ? "세로로 돌리기" : "가로로 돌리기"} side="bottom">
                <button className="tool-button" aria-label="가로/세로 돌리기" aria-pressed={view.landscape} onClick={() => setView({ ...view, landscape: !view.landscape })}>
                  <RotateIcon />
                </button>
              </Hint>
            </>
          )}
          <Hint content={big ? "전체 화면 끝내기 (Esc)" : "전체 화면"} side="bottom">
            <button className="tool-button" aria-label={big ? "전체 화면 끝내기" : "전체 화면"} aria-pressed={big} onClick={toggleFullscreen}>
              {big ? <CollapseIcon /> : <ExpandIcon />}
            </button>
          </Hint>
        </div>
        <div className="toolbar-side end">
          {hasEdits && (
            <label className="compare">
              <Switch checked={showOriginal} onChange={setShowOriginal} label="편집 전 값으로 보기" />
              편집 전 값으로 보기
            </label>
          )}
        </div>
      </div>
      <div ref={wrap} className={`frame-wrap ${mobile ? "mobile" : "desktop"}${hasEdits && !showOriginal ? " editing" : ""}`}>
        {/* One iframe for both modes: moving it in the tree would reload the preview. The slot takes the
            scaled size so the frame centers without overflowing; the device scales from its corner. */}
        {/* Scrolls when the device is zoomed past the canvas; centered otherwise. */}
        <div className="frame-scroll">
          <div className="device-slot" style={mobile ? { width: (screen.width + BEZEL * 2) * scale, height: (screen.height + BEZEL * 2) * scale } : undefined}>
            <div
              className="device"
              style={
                mobile
                  ? { width: screen.width + BEZEL * 2, height: screen.height + BEZEL * 2, padding: BEZEL, borderRadius: device.radius ? device.radius + BEZEL : 20, transform: `scale(${scale})` }
                  : undefined
              }
            >
              <iframe ref={frame} title="컴포넌트 미리보기" src={src} style={mobile ? { width: screen.width, height: screen.height, borderRadius: device.radius } : undefined} />
              {mobile && device.fold && <span className={`crease${view.landscape ? " horizontal" : ""}`} aria-hidden />}
            </div>
          </div>
        </div>
        {mobile && (
          <div className="zoom-control" role="group" aria-label="미리보기 배율">
            <span className="zoom-size">
              {screen.width} × {screen.height}
            </span>
            <button aria-label="축소" disabled={percent <= ZOOM_STEPS[0]} onClick={() => stepZoom(-1)}>
              −
            </button>
            <Hint content={zoom === "fit" ? "100%로 보기 (1 CSS px = 1 px)" : "칸에 맞추기"} side="top">
              <button className="zoom-value" aria-label={zoom === "fit" ? `맞춤 ${percent}%, 누르면 100%` : `${percent}%, 누르면 맞춤`} onClick={() => setView({ ...view, zoom: zoom === "fit" ? 100 : "fit" })}>
                {zoom === "fit" ? `맞춤 ${percent}%` : `${percent}%`}
              </button>
            </Hint>
            <button aria-label="확대" disabled={percent >= ZOOM_STEPS[ZOOM_STEPS.length - 1]} onClick={() => stepZoom(1)}>
              +
            </button>
          </div>
        )}
      </div>
      {hasEdits && <p className="frame-note">{showOriginal ? "편집 전 값으로 보는 중" : "편집값을 미리보기에만 적용 중 · 원본 파일은 Apply할 때 바뀐다"}</p>}
    </div>
    </PortalContainer.Provider>
  );
}
