import { useEffect, useMemo, useState } from "react";
import { api, ApiError, type InspectResult, type JsxAttribute, type LiveValue, type PropSchema, type PropValue, type Selection } from "../api.ts";
import { NumberInput, Select, Switch } from "../controls.tsx";
import { ResetIcon } from "../icons.tsx";

/** Props that never make sense to edit by hand. */
const HIDDEN = new Set(["key", "ref", "style"]);

type Edits = Record<string, PropValue>;

interface Row {
  key: string;
  schema?: PropSchema;
  attr?: JsxAttribute;
  live: LiveValue | undefined;
}

const isPrimitive = (v: LiveValue | undefined): v is PropValue => v === null || ["string", "number", "boolean"].includes(typeof v);

function summary(v: LiveValue | undefined): string {
  if (v && typeof v === "object" && "kind" in v) {
    if (v.kind === "array") return `배열 ${v.length}개`;
    if (v.kind === "node") return "React 요소";
    if (v.kind === "object") return "객체";
    if (v.kind === "function") return "함수";
  }
  return "";
}

function rowsOf(selection: Selection, info: InspectResult | undefined): Row[] {
  const schema = info?.schema ?? [];
  const attrs = info?.element.attributes ?? [];
  const keys: string[] = [];
  const add = (k: string) => {
    if (!keys.includes(k) && !HIDDEN.has(k) && !k.startsWith("data-pottery-") && k !== "...") keys.push(k);
  };
  schema.forEach((s) => add(s.name));
  attrs.forEach((a) => add(a.name));
  Object.keys(selection.props).forEach(add);
  return keys
    .map((key) => ({ key, schema: schema.find((s) => s.name === key), attr: attrs.find((a) => a.name === key), live: selection.props[key] }))
    .filter((r) => !(r.live && typeof r.live === "object" && "kind" in r.live && r.live.kind === "function"))
    .filter((r) => !(r.schema?.type === "other" && !isPrimitive(r.live) && !r.attr));
}

function PropControl({ row, value, onChange }: { row: Row; value: PropValue | undefined; onChange: (v: PropValue) => void }) {
  const type = row.schema?.type;
  const label = row.key;
  if (type === "select" && row.schema?.options) {
    return <Select label={label} value={value == null ? "" : String(value)} onChange={onChange} placeholder="기본값" options={row.schema.options.map((o) => ({ label: o, value: o }))} />;
  }
  if (type === "boolean" || typeof value === "boolean") return <Switch label={label} checked={value === true} onChange={onChange} />;
  if (type === "number" || typeof value === "number") return <NumberInput label={label} value={typeof value === "number" ? value : 0} onChange={onChange} />;
  return <input className="pill-input wide" aria-label={label} value={value == null ? "" : String(value)} spellCheck={false} onChange={(e) => onChange(e.target.value)} />;
}

export function SelectionPanel({
  selection,
  onClose,
  onLive,
}: {
  selection: Selection;
  onClose: () => void;
  /** Live edits for the preview; `saved` once the source holds them. */
  onLive: (override: { src: string; props: Record<string, PropValue | undefined>; saved?: boolean }) => void;
}) {
  const [info, setInfo] = useState<InspectResult>();
  const [error, setError] = useState<string>();
  const [edits, setEdits] = useState<Edits>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string>();
  const [version, setVersion] = useState(0);

  // A new selection starts clean; the source is read again whenever it may have changed.
  useEffect(() => {
    setEdits({});
    setSaved(undefined);
  }, [selection.src]);
  useEffect(() => {
    let live = true;
    setError(undefined);
    api
      .inspect({ src: selection.src, component: selection.component, module: selection.module })
      .then((r) => live && setInfo(r))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [selection.src, version]);

  const rows = useMemo(() => rowsOf(selection, info), [selection, info]);
  const where = info ? (info.ref.kind === "jsx" ? `${info.ref.file}:${info.ref.line}` : `${info.ref.file} · ${info.ref.story} 예제 args`) : selection.src;
  const name = info?.element.name || selection.component;

  const setEdit = (key: string, value: PropValue | undefined) => {
    const next = { ...edits };
    if (value === undefined) delete next[key];
    else next[key] = value;
    setEdits(next);
    setSaved(undefined);
    // null removes the prop in the source; live, the component default applies again.
    onLive({ src: selection.src, props: Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v === null ? undefined : v])) });
  };

  const reset = () => {
    setEdits({});
    onLive({ src: selection.src, props: {} });
  };

  const apply = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const result = await api.saveProps({ src: selection.src, name, props: edits });
      onLive({ src: selection.src, props: {}, saved: true });
      setEdits({});
      setSaved(result.file);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    setBusy(true);
    try {
      await api.undoSource();
      setSaved(undefined);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const replace = async (f: InspectResult["findings"][number], to: string) => {
    setBusy(true);
    try {
      await api.replace({ file: f.file, line: f.line, column: f.column, from: f.text, to });
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const editCount = Object.keys(edits).length;

  return (
    <div className="selection">
      <header className="selection-head">
        <div>
          <h3>{name}</h3>
          <p className="mono">{where}</p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="선택 해제">
          <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden>
            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {selection.instances > 1 && <p className="notice warn">같은 코드에서 {selection.instances}개가 그려진다. 바꾸면 모두 바뀐다.</p>}
      {error && <p className="notice error">{error}</p>}

      <section className="ed-section">
        {!info && !error && <p className="ed-note">소스를 읽는 중…</p>}
        {info &&
          rows.map((row) => {
            const computed = row.attr?.kind === "expression";
            const changed = row.key in edits;
            const sourceValue = row.attr?.kind === "literal" ? row.attr.value : undefined;
            const value = changed ? edits[row.key] : isPrimitive(row.live) ? row.live : (sourceValue ?? row.schema?.default ?? undefined);
            const editable = !computed && (isPrimitive(row.live) || row.live === undefined || (row.live as { kind?: string })?.kind === "undefined" || row.schema?.type === "select" || row.schema?.type === "boolean");
            return (
              <div key={row.key} className={`prop-row${changed ? " changed" : ""}`}>
                <span className="prop-label mono" title={row.schema?.description}>
                  {row.key}
                </span>
                <div className="prop-control">
                  {computed ? (
                    <span className="computed" title={row.attr!.source}>
                      <span className="mono">{row.attr!.source.length > 22 ? `${row.attr!.source.slice(0, 21)}…` : row.attr!.source}</span>
                      <span className="pill">코드에서 계산됨</span>
                    </span>
                  ) : editable ? (
                    <>
                      <PropControl row={row} value={value ?? undefined} onChange={(v) => setEdit(row.key, v === sourceValue && !changed ? undefined : v)} />
                      {(changed || row.attr) && (
                        <button
                          className="icon-button small"
                          aria-label={changed ? `${row.key} 편집 취소` : `${row.key}를 소스에서 지워 기본값으로`}
                          title={changed ? "편집 취소" : "소스에서 지워 기본값으로"}
                          onClick={() => setEdit(row.key, changed ? undefined : null)}
                        >
                          <ResetIcon width={14} height={14} />
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="muted small-text">{summary(row.live)}</span>
                  )}
                </div>
              </div>
            );
          })}
      </section>

      {info && info.findings.length > 0 && (
        <section className="ed-section">
          <h3>Drift</h3>
          {info.findings.map((f) => {
            const best = f.candidates?.find((c) => c.recommended) ?? f.candidates?.[0];
            return (
              <div key={`${f.line}:${f.column}:${f.text}`} className="finding-row">
                <p>
                  <span className={`pill ${f.severity === "error" ? "pill-error" : ""}`}>{f.severity}</span> <code>{f.text}</code> {f.message}
                </p>
                {best && (
                  <button className="link" disabled={busy} onClick={() => replace(f, best.replacement)}>
                    {best.replacement}(으)로 바꾸기
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      <footer className="selection-foot">
        {saved ? (
          <p className="saved">
            {saved}에 저장했다.{" "}
            <button className="link" disabled={busy} onClick={undo}>
              되돌리기
            </button>
          </p>
        ) : (
          <p className="muted small-text">{editCount ? `바꾼 값 ${editCount}개 · 미리보기에만 적용 중` : "값을 바꾸면 미리보기에 바로 보인다"}</p>
        )}
        <div className="foot-actions">
          <button className="secondary" disabled={!editCount || busy} onClick={reset}>
            취소
          </button>
          <button className="primary" disabled={!editCount || busy} onClick={apply}>
            소스에 저장
          </button>
        </div>
      </footer>
    </div>
  );
}
