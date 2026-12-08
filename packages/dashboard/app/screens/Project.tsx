import { useEffect, useMemo, useState } from "react";
import { api, type CheckReport, type DashboardState } from "../api.ts";
import { ChevronIcon, FileIcon16, FolderIcon16, FolderOpenIcon16, SearchIcon } from "../icons.tsx";
import { reviewPending } from "../catalog.ts";
import { useT } from "../i18n.tsx";
import { editorLink, ruleLabel } from "./Drift.tsx";

type FileReport = CheckReport["files"][number];

interface TreeNode {
  /** Shown name; a chain of single-folder parents is merged into one row (`components / ui`). */
  name: string;
  path: string;
  children: TreeNode[];
  drift: number;
  usesSystem: boolean;
  file?: FileReport;
}

type Filter = "all" | "system" | "drift";

const activeFindings = (file: FileReport) => file.findings.filter((f) => f.severity !== "off" && !f.baseline && !f.exception?.valid).length;

function buildTree(files: FileReport[]): TreeNode {
  type Raw = { name: string; path: string; children: Map<string, Raw>; file?: FileReport };
  const root: Raw = { name: "", path: "", children: new Map() };
  for (const file of files) {
    let node = root;
    const parts = file.file.split("/");
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      if (!node.children.has(part)) node.children.set(part, { name: part, path, children: new Map() });
      node = node.children.get(part)!;
    });
    node.file = file;
  }
  const finish = (raw: Raw): TreeNode => {
    let current = raw;
    let name = raw.name;
    // Compact folders: src/components/ui with nothing else in between reads as one row.
    while (raw !== root && !current.file && current.children.size === 1) {
      const only = [...current.children.values()][0];
      if (only.file) break;
      name = name ? `${name} / ${only.name}` : only.name;
      current = only;
    }
    const children = [...current.children.values()]
      .map(finish)
      .sort((a, b) => Number(!!a.file) - Number(!!b.file) || a.name.localeCompare(b.name));
    const drift = current.file ? activeFindings(current.file) : children.reduce((n, c) => n + c.drift, 0);
    const usesSystem = current.file ? current.file.components.length > 0 : children.some((c) => c.usesSystem);
    return { name, path: current.path, children, drift, usesSystem, file: current.file };
  };
  return finish(root);
}

function matches(file: FileReport, query: string, filter: Filter) {
  if (filter === "system" && file.components.length === 0) return false;
  if (filter === "drift" && activeFindings(file) === 0) return false;
  return !query || file.file.toLowerCase().includes(query.toLowerCase());
}

/** Folders that hold Drift start open, so problems are one look away. */
function initiallyOpen(node: TreeNode, out = new Set<string>()): Set<string> {
  for (const c of node.children) {
    if (!c.file && c.drift > 0) {
      out.add(c.path);
      initiallyOpen(c, out);
    }
  }
  return out;
}

function TreeRows({
  nodes,
  open,
  toggle,
  selected,
  onSelect,
  forceOpen,
}: {
  nodes: TreeNode[];
  open: Set<string>;
  toggle: (path: string) => void;
  selected?: string;
  onSelect: (path: string) => void;
  forceOpen: boolean;
}) {
  const t = useT().project;
  return (
    <ul className="tree" role="group">
      {nodes.map((node) => {
        const isOpen = forceOpen || open.has(node.path);
        return (
          <li key={node.path} role="treeitem" aria-expanded={node.file ? undefined : isOpen} aria-selected={node.file ? selected === node.path : undefined}>
            <button
              className={`tree-row${node.file ? " file" : " dir"}${selected === node.path ? " selected" : ""}`}
              onClick={() => (node.file ? onSelect(node.path) : toggle(node.path))}
              title={node.path}
            >
              <span className="tree-chevron">{!node.file && <ChevronIcon style={{ transform: isOpen ? "rotate(90deg)" : undefined }} />}</span>
              <span className="tree-icon">{node.file ? <FileIcon16 /> : isOpen ? <FolderOpenIcon16 /> : <FolderIcon16 />}</span>
              <span className="tree-name">{node.name}</span>
              <span className="tree-badges">
                {node.file && node.usesSystem && <span className="tree-ds" title={t.usesSystem} />}
                {node.drift > 0 && <span className="pill pill-error">{node.drift}</span>}
              </span>
            </button>
            {!node.file && isOpen && <TreeRows nodes={node.children} open={open} toggle={toggle} selected={selected} onSelect={onSelect} forceOpen={forceOpen} />}
          </li>
        );
      })}
    </ul>
  );
}

function FileDetail({ file, state }: { file: FileReport; state: DashboardState }) {
  const t = useT().project;
  const components = new Map(state.components.map((c) => [c.name, c]));
  const catalog = new Map(state.catalog.map((c) => [c.name, c]));
  // The file's own story, or the file itself when it is a page the preview renders directly.
  const story = state.stories.find((s) => s.file === file.file.replace(/\.(tsx|jsx)$/, ".stories.$1")) ?? state.stories.find((s) => s.id.startsWith("page:") && s.file === file.file);
  const active = file.findings.filter((f) => f.severity !== "off");
  return (
    <div className="file-detail">
      <header className="file-head">
        <div>
          <h2 className="mono">{file.file.split("/").pop()}</h2>
          <p className="mono muted small-text">{file.file}</p>
        </div>
        <div className="file-actions">
          {story && (
            <a className="button secondary" href={`#${story.id.startsWith("page:") ? "pages" : "components"}/${encodeURIComponent(story.id)}`}>
              {t.openInPreview}
            </a>
          )}
          <a className="button secondary" href={editorLink(state.project.root, file.file, 1)}>
            {t.openInEditor}
          </a>
        </div>
      </header>

      <section className="detail-card">
        <h3>
          {t.componentsInUse} <span className="count">{file.components.length}</span>
        </h3>
        {file.components.length === 0 ? (
          <p className="muted small-text">{t.noComponents}</p>
        ) : (
          <ul className="component-list">
            {file.components.map((name) => {
              const c = components.get(name);
              return (
                <li key={name}>
                  <strong>{name}</strong>
                  {c ? (
                    <span className="meta-line">
                      <span className={`pill maturity-${c.maturity}`}>{c.maturity}</span>
                      {reviewPending(c.maturity, catalog.get(name)) && (
                        <span className="pill" title={t.reviewPendingHint}>
                          {t.reviewPending}
                        </span>
                      )}
                      <span className="pill">v{c.version}</span>
                      {c.modified.length > 0 && <span className="pill pill-warn">{t.modified}</span>}
                    </span>
                  ) : (
                    <span className="muted small-text">{t.notInLock}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="detail-card">
        <h3>
          {t.tokensUsed} <span className="count">{file.tokens.length}</span>
        </h3>
        {file.tokens.length === 0 ? (
          <p className="muted small-text">{t.none}</p>
        ) : (
          <div className="token-chips">
            {file.tokens.map((token) => (
              <code key={token}>{token}</code>
            ))}
          </div>
        )}
      </section>

      <section className="detail-card">
        <h3>
          Drift <span className={`count${activeFindings(file) ? " error" : ""}`}>{active.length}</span>
        </h3>
        {active.length === 0 ? (
          <p className="muted small-text">{t.none}</p>
        ) : (
          <ul className="finding-list">
            {active.map((f, i) => (
              <li key={i}>
                <a className="mono" href={editorLink(state.project.root, f.file, f.line)}>
                  {f.line}:{f.column}
                </a>
                <span className={`pill ${f.severity === "error" ? "pill-error" : ""}`}>{ruleLabel(f.rule)}</span>
                <code>{f.text}</code>
                {f.baseline && <span className="pill">{t.baseline}</span>}
                {f.exception?.valid && <span className="pill">{t.exception}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ProjectScreen({ state }: { state: DashboardState }) {
  const t = useT().project;
  const [report, setReport] = useState<CheckReport | undefined>();
  const [selected, setSelected] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string>();

  useEffect(() => {
    api.drift().then(
      (r) => {
        setReport(r);
        setOpen(initiallyOpen(buildTree(r.files)));
      },
      (e: Error) => setError(e.message),
    );
  }, []);

  const visible = useMemo(() => report?.files.filter((f) => matches(f, query, filter)) ?? [], [report, query, filter]);
  const tree = useMemo(() => buildTree(visible), [visible]);
  const file = report?.files.find((f) => f.file === selected);
  const narrowed = !!query || filter !== "all";
  const toggle = (path: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  const counts = report && {
    all: report.files.length,
    system: report.files.filter((f) => f.components.length > 0).length,
    drift: report.files.filter((f) => activeFindings(f) > 0).length,
  };

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>{t.title}</h2>
        </header>
        <div className="tree-tools">
          <label className="tree-search">
            <SearchIcon />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.findByName} aria-label={t.findByName} spellCheck={false} />
          </label>
          {counts && (
            <div className="chips" role="group" aria-label={t.fileFilter}>
              {(
                [
                  ["all", t.filters.all, counts.all],
                  ["system", t.filters.system, counts.system],
                  ["drift", t.filters.drift, counts.drift],
                ] as const
              ).map(([id, label, n]) => (
                <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {label} <span className="muted">{n}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="editor-body tree-body" role="tree" aria-label={t.projectFiles}>
          {error ? (
            <p className="notice error">{t.analyzeFailed(error)}</p>
          ) : !report ? (
            <p className="ed-note">{t.analyzing}</p>
          ) : visible.length === 0 ? (
            <p className="ed-note">{t.noMatch}</p>
          ) : (
            <TreeRows nodes={tree.children} open={open} toggle={toggle} selected={selected} onSelect={setSelected} forceOpen={narrowed} />
          )}
        </div>
      </aside>
      <section className="canvas detail-canvas">
        {file ? (
          <FileDetail file={file} state={state} />
        ) : (
          <div className="empty-detail">
            <FileIcon16 width={28} height={28} />
            <p>{t.emptyDetail}</p>
            <p className="muted small-text">{t.legend}</p>
          </div>
        )}
      </section>
    </div>
  );
}
