import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
  /** Desktop screen: "fit" follows the canvas; otherwise one of DESKTOP_SIZES. */
  desktop: string;
}

/** Common desktop viewports (the former width presets, with typical heights). */
const DESKTOP_SIZES = [
  { id: "1024x768", label: "1024 × 768", width: 1024, height: 768 },
  { id: "1280x800", label: "1280 × 800 · 노트북", width: 1280, height: 800 },
  { id: "1440x900", label: "1440 × 900", width: 1440, height: 900 },
  { id: "1920x1080", label: "1920 × 1080 · FHD", width: 1920, height: 1080 },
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
      // Ctrl/⌘ + wheel or a pinch over the page itself: the page reports it in its own coordinates.
      if (data?.type === "pottery:zoom-wheel") {
        const d = e.data as { deltaY: number; x: number; y: number };
        const r = frame.current?.getBoundingClientRect();
        const s = scaleRef.current;
        zoomAtRef.current(Math.exp(-d.deltaY * 0.0015), r ? r.left + d.x * s : undefined, r ? r.top + d.y * s : undefined);
      }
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
  // Both modes are a canvas. Mobile shows a device at its real CSS size in a frame; desktop's "device" is
  // the canvas itself (no frame), so 맞춤 is 100% and zooming magnifies or shrinks the page.
  const bezel = mobile ? BEZEL : 0;
  const deskSize = mobile ? undefined : DESKTOP_SIZES.find((d) => d.id === view.desktop);
  // A fixed screen: a phone, or a chosen desktop size. Otherwise desktop follows the canvas.
  const sized = mobile || !!deskSize;
  const screen = mobile
    ? view.landscape
      ? (device.landscape ?? { width: device.height, height: device.width })
      : { width: device.width, height: device.height }
    : deskSize
      ? { width: deskSize.width, height: deskSize.height }
      : { width: Math.max(320, Math.round(available.width)), height: Math.max(240, Math.round(available.height)) };
  // A fixed screen keeps its real CSS size and is scaled down to fit the canvas.
  const fitScale =
    sized && available.width > 64 && available.height > 64
      ? Math.min(1, (available.width - 32) / (screen.width + bezel * 2), (available.height - 32) / (screen.height + bezel * 2))
      : 1;
  const [deskZoom, setDeskZoom] = useState<"fit" | number>("fit");
  const zoom = mobile ? (view.zoom ?? "fit") : deskZoom;
  const setZoom = (z: "fit" | number) => (mobile ? setView((v) => ({ ...v, zoom: z })) : setDeskZoom(z));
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
  const scroller = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const panRef = useRef(pan);
  panRef.current = pan;
  // A new device or orientation puts the device back in the middle (going back to 맞춤 does so too, where it is chosen).
  useEffect(() => setPan({ x: 0, y: 0 }), [view.device, view.landscape, view.mode, view.desktop]);

  const zoomAt = (factor: number, clientX?: number, clientY?: number) => {
    const el = scroller.current;
    if (!el) return;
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
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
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
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || typing(e.target)) return;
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
    const el = scroller.current;
    if (!el || (e.button !== 0 && e.button !== 1)) return;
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
          {!mobile && (
            <Select
              className="device-select"
              label="화면 크기"
              value={view.desktop ?? "fit"}
              onChange={(id) => {
                setView({ ...view, desktop: id });
                setDeskZoom("fit");
              }}
              options={[{ label: "맞춤 · 캔버스 크기", value: "fit" }, ...DESKTOP_SIZES.map((d) => ({ label: d.label, value: d.id }))]}
              valueLabel={(id) => (id === "fit" ? "맞춤" : (DESKTOP_SIZES.find((d) => d.id === id)?.label.split(" · ")[0] ?? id))}
            />
          )}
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
      <div ref={wrap} className={`frame-wrap ${mobile ? "mobile" : "desktop"}${sized ? " sized" : ""}${hasEdits && !showOriginal ? " editing" : ""}`}>
        {/* One iframe for both modes: moving it in the tree would reload the preview. The slot takes the
            scaled size so the frame centers without overflowing; the device scales from its corner. */}
        {/* The canvas: the device is centred, then offset by the pan. */}
        <div
          ref={scroller}
          className={`frame-scroll${spaceHeld ? " pan-ready" : ""}${panning ? " panning" : ""}`}
          onPointerDown={startPan}
          onDoubleClick={(e) => {
            if (e.target !== scroller.current) return;
            setZoom("fit");
            setPan({ x: 0, y: 0 });
          }}
        >
          <div
            className="device-slot"
            style={{ width: (screen.width + bezel * 2) * scale, height: (screen.height + bezel * 2) * scale, transform: `translate(${pan.x}px, ${pan.y}px)` }}
          >
            <div
              className="device"
              style={{
                width: screen.width + bezel * 2,
                height: screen.height + bezel * 2,
                padding: bezel,
                borderRadius: mobile ? (device.radius ? device.radius + BEZEL : 20) : 0,
                transform: `scale(${scale})`,
              }}
            >
              <iframe ref={frame} title="컴포넌트 미리보기" src={src} style={{ width: screen.width, height: screen.height, borderRadius: mobile ? device.radius : 0 }} />
              {mobile && device.fold && <span className={`crease${view.landscape ? " horizontal" : ""}`} aria-hidden />}
              {(spaceHeld || panning) && <span className="pan-shield" aria-hidden />}
            </div>
          </div>
        </div>
        {(sized || zoom !== "fit" || pan.x !== 0 || pan.y !== 0) && (
          <div className="zoom-control" role="group" aria-label="미리보기 배율">
            <span className="zoom-size">
              {screen.width} × {screen.height}
            </span>
            <button aria-label="축소" disabled={percent <= ZOOM_STEPS[0]} onClick={() => stepZoom(-1)}>
              −
            </button>
            <Hint content={`${zoom === "fit" ? "100%로 보기 (1 CSS px = 1 px)" : "칸에 맞추기"} · Ctrl+휠·핀치로 확대·축소, 빈 곳·테두리를 끌거나 휠로 이동, 빈 곳 더블클릭으로 원위치`} side="top">
              <button className="zoom-value" aria-label={zoom === "fit" && sized ? `맞춤 ${percent}%, 누르면 100%` : `${percent}%, 누르면 맞춤`} onClick={() => {
                  setZoom(zoom === "fit" && sized ? 100 : "fit");
                  setPan({ x: 0, y: 0 });
                }}>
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
