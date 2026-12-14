import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, type DashboardState, type Edits, type PreviewResult, type SeedsPatch } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { colorEditsCss } from "../instantCss.ts";
import { latestRequest } from "../latest.ts";
import { useT } from "../i18n.tsx";
import { useAction } from "../useAction.ts";

export interface TokenEditorProps {
  state: DashboardState;
  onApplied: (message: string) => void;
  onConflict: () => void;
  onDraft: (state: "clean" | "dirty" | "saving") => void;
}

export function useTokenEditor({ state, onApplied, onConflict, onDraft }: TokenEditorProps) {
  const m = useT().theme;
  const [edits, setEdits] = useState<Edits>({});
  const [patch, setPatch] = useState<SeedsPatch>({});
  const [result, setResult] = useState<{ preview: PreviewResult; edits: Edits; patch: SeedsPatch; state: DashboardState }>();
  const preview = result?.preview;
  const current = result?.edits === edits && result.patch === patch && result.state === state;
  const [previewError, setPreviewError] = useState<Error>();
  const [saveError, setSaveError] = useState<string>();
  const [run, busy] = useAction(setSaveError);
  const [showChanges, setShowChanges] = useState(false);
  const seedChanges = Object.entries(patch).flatMap(([k, v]) => (v && typeof v === "object" ? Object.keys(v).map((sub) => `${k}.${sub}`) : [k]));
  const changeCount = Object.keys(edits).length + seedChanges.length;

  const draft = busy ? "saving" : changeCount ? "dirty" : "clean";
  useEffect(() => {
    onDraft(draft);
    if (draft === "clean") return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      onDraft("clean");
    };
  }, [draft, onDraft]);

  // A colour drag changes the edits on every pointer move. The server sees the newest edits at most once
  // per frame with one request out at a time, and always the final value; a reset aborts what is out.
  const [previewer] = useState(() =>
    latestRequest<{ edits: Edits; patch: SeedsPatch; state: DashboardState }, NonNullable<typeof result>>({
      run: async (v, signal) => ({ ...v, preview: await api.previewTokens(v.edits, v.patch, signal) }),
      onResult: (r) => {
        setResult(r);
        setPreviewError(undefined);
      },
      onError: (e) => {
        setResult(undefined);
        setPreviewError(e);
      },
    }),
  );
  useEffect(() => () => previewer.cancel(), [previewer]);
  useEffect(() => {
    if (changeCount === 0) {
      previewer.cancel();
      setResult(undefined);
      setPreviewError(undefined);
      setSaveError(undefined);
      return;
    }
    previewer.push({ edits, patch, state });
  }, [edits, patch, state, changeCount, previewer]);

  // Values shown in the panel follow the edits (a seed change regenerates every token).
  const tokens = preview?.tokens ?? state.tokens.semantic;
  // Edited colours reach the preview at once, ahead of the server's stylesheet; seed changes, which
  // regenerate whole palettes, wait for the server.
  const instantCss = useMemo(() => colorEditsCss(edits, tokens), [edits, tokens]);
  const previewCss = changeCount && (preview || instantCss) ? [preview?.css, instantCss].filter(Boolean).join("\n") : undefined;

  const setEdit = (path: string, v: Edits[string] | undefined) =>
    setEdits((prev) => {
      const next = { ...prev };
      if (v === undefined) delete next[path];
      else next[path] = v;
      return next;
    });

  const panel = useRef<HTMLElement>(null);
  const focusPanel = () => {
    const root = panel.current;
    if (root) (root.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? root).focus();
  };
  const reset = () => {
    previewer.cancel();
    setResult(undefined);
    setShowChanges(false);
    setEdits({});
    setPatch({});
    setPreviewError(undefined);
    setSaveError(undefined);
  };

  const apply = () =>
    run(async () => {
      if (!current || !preview || preview.contrast.length) return;
      setSaveError(undefined);
      try {
        const result = await api.applyTokens(edits, patch, state.overridesHash);
        if (document.activeElement === document.body || document.activeElement?.closest(".editor-foot")) focusPanel();
        reset();
        onApplied(m.applied(result.files.join(", ")));
      } catch (e) {
        // Remounting here (onApplied) would throw away the edits and this very message.
        if (e instanceof ApiError && e.data.conflict) onConflict();
        throw e;
      }
    });

  const fieldError = (path: string) =>
    previewError instanceof ApiError && Array.isArray(previewError.data.paths) && previewError.data.paths.includes(path)
      ? previewError.message : undefined;

  // While the next preview is pending the previous CSS may still be visible. Only save a validated snapshot.
  return { changeCount, seedChanges, edits, setEdit, patch, setPatch, tokens, previewCss, preview, current,
    panel, reset, discard: () => { focusPanel(); reset(); }, apply, busy, fieldError, error: previewError?.message ?? saveError, showChanges, setShowChanges };
}

export function TokenFooter({ editor, onDiscard }: { editor: ReturnType<typeof useTokenEditor>; onDiscard?: () => void }) {
  const { theme: m, components } = useT();
  const { changeCount, seedChanges, edits, preview, current, busy, error, apply, showChanges, setShowChanges } = editor;
  if (!changeCount) return null;
  const local = Object.keys(edits).filter(path => path.startsWith("component.")).length;
  return (
    <footer className="editor-foot">
      <div className="token-destination">{components.changeScope(local, changeCount - local)}</div>
      {current && !!preview?.diffs.length && (
        <div className="token-destination">{components.saveTo} · {preview.diffs.map(d => d.file).join(", ")}</div>
      )}
      {showChanges && (
        <div className="changes">
          {seedChanges.map((c) => (
            <div key={c} className="change">
              <code>seeds.{c}</code>
            </div>
          ))}
          {Object.entries(edits).map(([path, v]) => (
            <div key={path} className="change">
              <code>{path}</code> → <strong>{v === null ? m.removed : typeof v === "string" ? v : `${v.light} / ${v.dark}`}</strong>
            </div>
          ))}
          {current && preview?.diffs.map((d) => <Diff key={d.file} file={d.file} lines={d.lines} />)}
        </div>
      )}
      {current && preview && preview.contrast.length > 0 && (
        <div role="alert" className="notice error">
          {m.contrastFailures(
            preview.contrast.length,
            preview.contrast.slice(0, 3).map((c) => `${c.foreground} (${c.mode}) ${c.ratio}:1`).join(", "),
            preview.contrast.length > 3,
          )}
        </div>
      )}
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="foot-bar">
        <button className="link" onClick={() => setShowChanges((v) => !v)}>
          {m.toggleChanges(changeCount, showChanges)}
        </button>
        {onDiscard && <button className="link" disabled={busy} onClick={onDiscard}>{m.discard}</button>}
        <button className="primary" onClick={apply} disabled={busy || !current || !preview || preview.contrast.length > 0}>
          {m.apply}
        </button>
      </div>
    </footer>
  );
}
