import { useEffect, useRef, useState } from "react";
import type { StoryEntry } from "./api.ts";

const VIEWPORTS = [
  { label: "자동", width: undefined },
  { label: "360", width: 360 },
  { label: "768", width: 768 },
  { label: "1280", width: 1280 },
];

export function PreviewFrame({ previewUrl, stories, vars, initialStory }: { previewUrl: string; stories: StoryEntry[]; vars?: Record<string, string>; initialStory?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [story, setStory] = useState(initialStory ?? stories[0]?.id ?? "");
  const [scheme, setScheme] = useState<"" | "light" | "dark">("");
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const previewOrigin = new URL(previewUrl).origin;
  // The iframe loads once; later story, token and mode changes travel by postMessage.
  const [src] = useState(() => `${previewUrl}?story=${encodeURIComponent(initialStory ?? stories[0]?.id ?? "")}`);

  const post = (msg: unknown) => frame.current?.contentWindow?.postMessage(msg, previewOrigin);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === previewOrigin && (e.data as { type?: string })?.type === "pottery:ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [previewOrigin]);

  useEffect(() => {
    if (ready && story) post({ type: "pottery:render", id: story });
  }, [ready, story]);
  useEffect(() => {
    if (ready) post({ type: "pottery:vars", vars: vars ?? {} });
  }, [ready, vars]);
  useEffect(() => {
    if (ready) post({ type: "pottery:mode", colorScheme: scheme || undefined });
  }, [ready, scheme]);

  const groups = new Map<string, StoryEntry[]>();
  for (const s of stories) groups.set(s.title, [...(groups.get(s.title) ?? []), s]);

  return (
    <div className="preview">
      <div className="toolbar">
        <select value={story} onChange={(e) => setStory(e.target.value)} aria-label="예제">
          {[...groups].map(([title, items]) => (
            <optgroup key={title} label={title}>
              {items.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <div className="segmented" role="group" aria-label="색상 스킴">
          {(["", "light", "dark"] as const).map((s) => (
            <button key={s || "os"} aria-pressed={scheme === s} onClick={() => setScheme(s)}>
              {s === "" ? "OS" : s}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="뷰포트">
          {VIEWPORTS.map((v) => (
            <button key={v.label} aria-pressed={width === v.width} onClick={() => setWidth(v.width)}>
              {v.label}
            </button>
          ))}
        </div>
        {vars && Object.keys(vars).length > 0 && <span className="pill pill-edit">편집값 적용 중 (원본은 그대로)</span>}
      </div>
      <div className="frame-wrap">
        <iframe
          ref={frame}
          title="컴포넌트 미리보기"
          src={src}
          style={{ width: width ? `${width}px` : "100%" }}
        />
      </div>
    </div>
  );
}
