import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { StoryEntry, StoryInfo } from "./api.ts";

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
  /** Edited token values to apply on top of the source. */
  vars?: Record<string, string>;
  /** Edited story args. */
  args?: Record<string, unknown>;
  onStoryInfo?: (info: StoryInfo) => void;
  height: string;
}

export function PreviewFrame({ previewUrl, stories, story, onStoryChange, showPicker, vars, args, onStoryInfo, height }: PreviewFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [scheme, setScheme] = useState<"" | "light" | "dark">("");
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [available, setAvailable] = useState(0);
  const [ready, setReady] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const previewOrigin = new URL(previewUrl).origin;
  // The iframe loads once; later story, token and mode changes travel by postMessage.
  const [src] = useState(() => `${previewUrl}?story=${encodeURIComponent(story)}`);
  const hasEdits = !!vars && Object.keys(vars).length > 0;

  const post = (msg: unknown) => frame.current?.contentWindow?.postMessage(msg, previewOrigin);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== previewOrigin) return;
      const data = e.data as { type?: string } & StoryInfo;
      if (data?.type === "pottery:ready") setReady(true);
      if (data?.type === "pottery:story") onStoryInfo?.({ id: data.id, hasRender: data.hasRender, args: data.args });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [previewOrigin, onStoryInfo]);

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
    if (ready) post({ type: "pottery:vars", vars: showOriginal ? {} : (vars ?? {}) });
  }, [ready, vars, showOriginal]);
  useEffect(() => {
    if (ready) post({ type: "pottery:mode", colorScheme: scheme || undefined });
  }, [ready, scheme]);

  // A fixed viewport wider than the pane is scaled down so the whole width stays visible.
  const scale = width && available && width > available ? available / width : 1;

  const groups = new Map<string, StoryEntry[]>();
  for (const s of stories) groups.set(s.title, [...(groups.get(s.title) ?? []), s]);

  return (
    <div className="preview">
      <div className="toolbar">
        {showPicker && (
          <label className="field">
            <span>예제</span>
            <select value={story} onChange={(e) => onStoryChange?.(e.target.value)}>
              {[...groups].map(([title, items]) => (
                <optgroup key={title} label={title}>
                  {items.map((s) => (
                    <option key={s.id} value={s.id}>
                      {title.split("/").pop()} · {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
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
            <input type="checkbox" checked={showOriginal} onChange={(e) => setShowOriginal(e.target.checked)} />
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
