import { useEffect, useMemo, useState } from "react";
import { api, ApiError, type DashboardState, type Edits, type PreviewResult, type ResolvedToken } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";

const NAMESPACE_LABEL: Record<string, string> = {
  color: "색상",
  spacing: "간격",
  radius: "래디어스",
  text: "글자 크기",
  shadow: "그림자",
  font: "서체",
  "font-weight": "굵기",
  breakpoint: "브레이크포인트",
  container: "컨테이너",
  default: "기본값",
};

function refLabel(ref: ResolvedToken["ref"]): string {
  if (!ref) return "";
  return typeof ref === "string" ? ref : `light ${ref.light} · dark ${ref.dark}`;
}

function TokenRow({ token, edit, onEdit }: { token: ResolvedToken; edit: Edits[string] | undefined; onEdit: (value: Edits[string] | undefined) => void }) {
  const isColor = token.type === "color";
  const twoModes = isColor && token.light !== token.dark;
  const value = edit === undefined ? undefined : edit;
  const light = value && typeof value === "object" ? value.light : typeof value === "string" ? value : token.light;
  const dark = value && typeof value === "object" ? value.dark : typeof value === "string" ? value : token.dark;
  const set = (mode: "light" | "dark" | "both", v: string) => {
    if (mode === "both") onEdit(v === token.light ? undefined : v);
    else {
      const next = { light, dark, [mode]: v };
      onEdit(next.light === token.light && next.dark === token.dark ? undefined : next);
    }
  };
  return (
    <div className={`token-row${edit !== undefined ? " edited" : ""}`}>
      <div className="token-name">
        <code>{token.cssVar}</code>
        <span className="muted">{token.path}</span>
        {token.description && <span className="muted">{token.description}</span>}
      </div>
      <div className="token-value">
        {twoModes ? (
          <>
            <ValueInput color={isColor} label="light" value={light} onChange={(v) => set("light", v)} />
            <ValueInput color={isColor} label="dark" value={dark} onChange={(v) => set("dark", v)} />
          </>
        ) : (
          <ValueInput color={isColor} value={light} onChange={(v) => set("both", v)} />
        )}
      </div>
      <div className="token-meta">
        <span className="muted mono">{refLabel(token.ref)}</span>
        {token.overridden && <span className="pill">개별 편집</span>}
        {token.extendable && <span className="pill">extendable</span>}
        {edit !== undefined && (
          <button className="link" onClick={() => onEdit(undefined)}>
            되돌리기
          </button>
        )}
      </div>
    </div>
  );
}

function ValueInput({ value, onChange, color, label }: { value: string; onChange: (v: string) => void; color: boolean; label?: string }) {
  return (
    <label className="value-input">
      {label && <span className="muted">{label}</span>}
      {color && /^#[0-9a-f]{6}$/i.test(value) && <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label ?? ""} 색 선택`} />}
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
    </label>
  );
}

export function TokensScreen({ state, onApplied }: { state: DashboardState; onApplied: () => void }) {
  const [edits, setEdits] = useState<Edits>({});
  const [filter, setFilter] = useState("");
  const [namespace, setNamespace] = useState("spacing");
  const [preview, setPreview] = useState<PreviewResult | undefined>();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | undefined>();
  const [busy, setBusy] = useState(false);

  const namespaces = useMemo(() => [...new Set(state.tokens.semantic.map((t) => t.namespace))], [state]);
  const editCount = Object.keys(edits).length;

  useEffect(() => {
    if (editCount === 0) {
      setPreview(undefined);
      return;
    }
    const timer = setTimeout(() => {
      api.previewTokens(edits).then(setPreview, (e: Error) => setMessage({ kind: "error", text: e.message }));
    }, 150);
    return () => clearTimeout(timer);
  }, [edits, editCount]);

  const visible = state.tokens.semantic.filter((t) => t.namespace === namespace && (!filter || t.path.includes(filter) || t.cssVar.includes(filter)));

  const apply = async () => {
    setBusy(true);
    setMessage(undefined);
    try {
      const result = await api.applyTokens(edits, state.overridesHash);
      setEdits({});
      setMessage({ kind: "ok", text: `Apply 완료: ${result.files.join(", ")}` });
      onApplied();
    } catch (e) {
      const data = e instanceof ApiError ? e.data : {};
      setMessage({ kind: "error", text: (e as Error).message + (data.conflict ? " (다시 불러온 뒤 검토한다)" : "") });
      if (data.conflict) onApplied();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="split">
      <section className="panel">
        <header className="panel-head">
          <h2>토큰 편집</h2>
          <input className="search" placeholder="토큰 검색" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </header>
        <nav className="tabs" aria-label="토큰 분류">
          {namespaces.map((ns) => (
            <button key={ns} aria-pressed={ns === namespace} onClick={() => setNamespace(ns)}>
              {NAMESPACE_LABEL[ns] ?? ns}
            </button>
          ))}
        </nav>
        <div className="token-list">
          {visible.map((t) => (
            <TokenRow
              key={t.path}
              token={t}
              edit={edits[t.path]}
              onEdit={(v) =>
                setEdits((prev) => {
                  const next = { ...prev };
                  if (v === undefined) delete next[t.path];
                  else next[t.path] = v;
                  return next;
                })
              }
            />
          ))}
        </div>
      </section>

      <section className="panel">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} vars={preview?.vars} initialStory={state.stories.find((s) => s.title.includes("Order"))?.id} />
        <div className="review">
          <h3>변경 검토</h3>
          {editCount === 0 ? (
            <p className="muted">토큰 값을 바꾸면 미리보기에만 적용된다. 원본 파일은 Apply할 때 바뀐다.</p>
          ) : (
            <>
              {preview && <Diff file={preview.diff.file} lines={preview.diff.lines} />}
              {preview && <p className="muted">Apply하면 다시 생성: {preview.generated.join(", ")}</p>}
              {preview && preview.contrast.length > 0 && (
                <div className="notice error">
                  <strong>대비 기준 미달 {preview.contrast.length}건. Apply할 수 없다</strong>
                  <ul>
                    {preview.contrast.map((c) => (
                      <li key={`${c.foreground}-${c.background}-${c.mode}`}>
                        {c.foreground} / {c.background} ({c.mode}): {c.ratio}:1, 기준 {c.required}:1
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="actions">
                <button className="secondary" onClick={() => setEdits({})} disabled={busy}>
                  모두 되돌리기
                </button>
                <button className="primary" onClick={apply} disabled={busy || !preview || preview.contrast.length > 0}>
                  Apply ({editCount})
                </button>
              </div>
            </>
          )}
          {message && <div className={`notice ${message.kind}`}>{message.text}</div>}
        </div>
      </section>
    </div>
  );
}
