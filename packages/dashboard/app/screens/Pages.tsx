import { useMemo, useState } from "react";
import type { DashboardState, StoryEntry } from "../api.ts";
import { FileIcon16, FolderIcon16, SearchIcon } from "../icons.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { useT } from "../i18n.tsx";
import { idFromHash, useInspect, usePreviewLink } from "../useInspect.ts";
import { SelectionPanel } from "./Inspect.tsx";

/** One page file and the components it exports (usually one). */
interface PageFile {
  file: string;
  dir: string;
  name: string;
  entries: StoryEntry[];
}

const isPage = (s: StoryEntry) => s.id.startsWith("page:") || !!s.pageFile;

function pageFiles(stories: StoryEntry[]): Map<string, PageFile[]> {
  const files = new Map<string, PageFile>();
  for (const s of stories.filter(isPage)) {
    const f = files.get(s.file) ?? { file: s.file, dir: s.file.split("/").slice(0, -1).join("/"), name: s.file.split("/").pop()!, entries: [] };
    f.entries.push(s);
    files.set(s.file, f);
  }
  const byDir = new Map<string, PageFile[]>();
  for (const f of [...files.values()].sort((a, b) => a.file.localeCompare(b.file))) byDir.set(f.dir, [...(byDir.get(f.dir) ?? []), f]);
  return byDir;
}

/**
 * Page files found in the codebase (preview.pages), rendered straight from the file. Inspect mode picks
 * the components on the page and edits them in the page source.
 */
export function PagesScreen({ state }: { state: DashboardState }) {
  const t = useT();
  const pages = useMemo(() => state.stories.filter(isPage).map(s =>
    s.pageFile ? { ...s, file: s.pageFile, name: t.pages.example(s.name) } : s), [state.stories, t]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(() => {
    const fromHash = idFromHash();
    return pages.some((p) => p.id === fromHash) ? fromHash : (pages[0]?.id ?? "");
  });
  const { inspecting, setInspecting, selection, override, setOverride, inspectError, setInspectError, onSelect, onSelectionProps, closeSelection, reset } = useInspect();

  const visible = useMemo(() => pages.filter((p) => !query || p.file.toLowerCase().includes(query.toLowerCase()) || p.name.toLowerCase().includes(query.toLowerCase())), [pages, query]);
  const groups = useMemo(() => pageFiles(visible), [visible]);

  const open = (id: string) => {
    setPage(id);
    history.replaceState(null, "", `#pages/${encodeURIComponent(id)}`);
    reset();
  };
  usePreviewLink(pages, open);

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>
            {t.pages.title} <span className="count">{pages.length}</span>
          </h2>
        </header>
        {selection ? (
          <div className="editor-body">
            <SelectionPanel key={selection.src} selection={selection} onClose={closeSelection} onLive={setOverride} />
          </div>
        ) : (
          <>
            <div className="tree-tools">
              <label className="tree-search">
                <SearchIcon />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.pages.search} aria-label={t.pages.search} spellCheck={false} />
              </label>
              {inspecting && <p className="notice confirm">{t.pages.inspectHint}</p>}
              {inspectError && <p className="notice error">{inspectError}</p>}
            </div>
            <div className="editor-body page-list">
              {pages.length === 0 ? (
                <div className="ed-note">
                  <p>{t.pages.notFound}</p>
                  <p>
                    {t.pages.searchHelp.before}
                    <code>src/pages</code>, <code>src/app/**/page.tsx</code>, <code>src/routes</code>, <code>src/views</code>, <code>src/screens</code>
                    {t.pages.searchHelp.afterDirs}
                    <code>pottery.config.ts</code>
                    {t.pages.searchHelp.afterConfig}
                    <code>preview.pages</code>
                    {t.pages.searchHelp.afterKey}
                  </p>
                </div>
              ) : visible.length === 0 ? (
                <p className="ed-note">{t.pages.noMatch(query)}</p>
              ) : (
                [...groups].map(([dir, files]) => (
                  <section key={dir}>
                    <h3 className="page-dir">
                      <FolderIcon16 width={14} height={14} />
                      {dir}
                    </h3>
                    <ul>
                      {files.map((f) =>
                        f.entries.map((e) => (
                          <li key={e.id}>
                            <button className={`page-row${e.id === page ? " selected" : ""}`} onClick={() => open(e.id)} title={`${f.file} · ${e.name}`}>
                              <FileIcon16 />
                              <span className="page-text">
                                <span className="page-name">{f.name}</span>
                                {f.entries.length > 1 || !e.id.endsWith("::default") ? <span className="page-export">{e.name}</span> : null}
                              </span>
                            </button>
                          </li>
                        )),
                      )}
                    </ul>
                  </section>
                ))
              )}
            </div>
          </>
        )}
      </aside>
      <section className="canvas">
        {page ? (
          <PreviewFrame
            previewUrl={state.previewUrl}
            stories={state.stories}
            story={page}
            inspecting={inspecting}
            onInspectingChange={setInspecting}
            selectedSrc={selection?.src ?? null}
            onSelect={onSelect}
            onSelectionProps={onSelectionProps}
            override={override}
            onInspectError={setInspectError}
          />
        ) : (
          <div className="empty-detail">
            <p>{t.pages.empty}</p>
          </div>
        )}
      </section>
    </div>
  );
}
