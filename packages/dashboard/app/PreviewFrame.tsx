import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PropValue, Selection, StoryEntry, StoryInfo } from "./api.ts";
import { Hint, Select, Switch } from "./controls.tsx";
import { InspectIcon } from "./icons.tsx";

const VIEWPORTS = [
  { label: "맞춤", width: undefined },
  { label: "360", width: 360 },
  { label: "768", width: 768 },
  { label: "1280", width: 1280 },
  { label: "1440", width: 1440 },
];
const SCHEMES = [
  { label: "OS 설정", value: "" },
  { label: "라이트", value: "light" },
  { label: "다크", value: "dark" },
] as const;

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
  height: string;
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
  height,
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
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [available, setAvailable] = useState(0);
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
    const observer = new ResizeObserver(() => setAvailable(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
    if (ready && onInspectingChange) post({ type: "pottery:inspect", on: inspecting, select: selectedSrc });
  }, [ready, inspecting, selectedSrc]);
  useEffect(() => {
    if (!ready || !override) return;
    post(override.saved ? { type: "pottery:override-clear", src: override.src } : { type: "pottery:override", src: override.src, props: override.props });
  }, [ready, override]);

  // A fixed viewport wider than the pane is scaled down so the whole width stays visible.
  const scale = width && available && width > available ? available / width : 1;

  const groups = new Map<string, StoryEntry[]>();
  for (const s of stories) groups.set(s.title, [...(groups.get(s.title) ?? []), s]);

  return (
    <div className="preview">
      <div className="toolbar">
        {onInspectingChange && (
          <Hint content={inspecting ? "요소 선택 끄기 (Esc로 선택 해제)" : "미리보기에서 요소를 골라 props를 바꾼다"} side="bottom">
            <button className={`inspect-toggle${inspecting ? " on" : ""}`} aria-pressed={inspecting} aria-label="요소 선택" onClick={() => onInspectingChange(!inspecting)}>
              <InspectIcon />
              <span>요소 선택</span>
            </button>
          </Hint>
        )}
        {showPicker && (
          <div className="field">
            <span>예제</span>
            <Select
              className="wide"
              label="예제"
              value={story}
              onChange={(id) => onStoryChange?.(id)}
              groups={[...groups].map(([title, items]) => ({ label: title, options: items.map((s) => ({ label: `${title.split("/").pop()} · ${s.name}`, value: s.id })) }))}
            />
          </div>
        )}
        <div className="field">
          <span>색상</span>
          <div className="segmented" role="group" aria-label="색상 스킴">
            {SCHEMES.map((s) => (
              <button key={s.label} aria-pressed={scheme === s.value} onClick={() => setScheme(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>너비</span>
          <div className="segmented" role="group" aria-label="뷰포트 너비">
            {VIEWPORTS.map((v) => (
              <button key={v.label} aria-pressed={width === v.width} onClick={() => setWidth(v.width)}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
        {scale < 1 && <span className="muted small-text">{Math.round(scale * 100)}%로 축소</span>}
        {hasEdits && (
          <label className="compare">
            <Switch checked={showOriginal} onChange={setShowOriginal} label="편집 전 값으로 보기" />
            편집 전 값으로 보기
          </label>
        )}
      </div>
      <div ref={wrap} className={`frame-wrap${hasEdits && !showOriginal ? " editing" : ""}`} style={{ height }}>
        <iframe
          ref={frame}
          title="컴포넌트 미리보기"
          src={src}
          style={{
            width: width ? `${width}px` : "100%",
            height: scale < 1 ? `${100 / scale}%` : "100%",
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: "top left",
          }}
        />
      </div>
      {hasEdits && <p className="frame-note">{showOriginal ? "편집 전 값으로 보는 중" : "편집값을 미리보기에만 적용 중 · 원본 파일은 Apply할 때 바뀐다"}</p>}
    </div>
  );
}
