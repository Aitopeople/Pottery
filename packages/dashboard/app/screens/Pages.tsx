import { useCallback, useMemo, useState } from "react";
import type { DashboardState, PropValue, Selection, StoryEntry } from "../api.ts";
import { FileIcon16, FolderIcon16, SearchIcon } from "../icons.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { SelectionPanel } from "./Inspect.tsx";

/** One page file and the components it exports (usually one). */
interface PageFile {
  file: string;
  dir: string;
  name: string;
  entries: StoryEntry[];
}

const isPage = (s: StoryEntry) => s.id.startsWith("page:");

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
  const pages = useMemo(() => state.stories.filter(isPage), [state.stories]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(() => {
    const fromHash = decodeURIComponent(location.hash.split("/").slice(1).join("/"));
    return pages.some((p) => p.id === fromHash) ? fromHash : (pages[0]?.id ?? "");
  });
  const [inspecting, setInspecting] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [override, setOverride] = useState<{ src: string; props: Record<string, PropValue | undefined>; saved?: boolean } | null>(null);
  const [inspectError, setInspectError] = useState<string>();

  const visible = useMemo(() => pages.filter((p) => !query || p.file.toLowerCase().includes(query.toLowerCase()) || p.name.toLowerCase().includes(query.toLowerCase())), [pages, query]);
  const groups = useMemo(() => pageFiles(visible), [visible]);

  const open = (id: string) => {
    setPage(id);
    history.replaceState(null, "", `#pages/${encodeURIComponent(id)}`);
    setSelection(null);
  };
  const onSelect = useCallback((s: Selection | null) => {
    setSelection(s);
    setInspectError(undefined);
  }, []);
  const onSelectionProps = useCallback((s: Selection) => setSelection((prev) => (prev && prev.src === s.src ? s : prev)), []);
  const closeSelection = () => {
    if (selection && override?.src === selection.src && !override.saved) setOverride({ src: selection.src, props: {} });
    setSelection(null);
  };

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>
            페이지 <span className="count">{pages.length}</span>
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
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="페이지 찾기" aria-label="페이지 찾기" spellCheck={false} />
              </label>
              {inspecting && <p className="notice confirm">페이지에서 컴포넌트를 클릭하면 여기서 props를 바꿀 수 있다. Esc로 선택을 푼다.</p>}
              {inspectError && <p className="notice error">{inspectError}</p>}
            </div>
            <div className="editor-body page-list">
              {pages.length === 0 ? (
                <div className="ed-note">
                  <p>페이지 파일을 찾지 못했다.</p>
                  <p>
                    기본으로 <code>src/pages</code>, <code>src/app/**/page.tsx</code>, <code>src/routes</code>, <code>src/views</code>, <code>src/screens</code>에서 export된 컴포넌트를 찾는다. 다른 곳에 있으면 <code>pottery.config.ts</code>의{" "}
                    <code>preview.pages</code>에 경로를 적는다.
                  </p>
                </div>
              ) : visible.length === 0 ? (
                <p className="ed-note">“{query}”에 맞는 페이지가 없다.</p>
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
                                {f.entries.length > 1 || e.name !== "기본" ? <span className="page-export">{e.name}</span> : null}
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
            <p>왼쪽에서 페이지를 고르면 여기에 띄운다.</p>
          </div>
        )}
      </section>
    </div>
  );
}
