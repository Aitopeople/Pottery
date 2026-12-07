import { useCallback, useEffect, useState, type ComponentType, type SVGProps } from "react";
import { api, CHANGED_EVENT, type DashboardState } from "./api.ts";
import { Hint, TooltipProvider } from "./controls.tsx";
import { ComponentsIcon, DriftIcon, FolderIcon, HistoryIcon, InfoIcon, Logo, PagesIcon, PaletteIcon } from "./icons.tsx";
import { PagesScreen } from "./screens/Pages.tsx";
import { ChangesScreen } from "./screens/Changes.tsx";
import { ComponentsScreen } from "./screens/Components.tsx";
import { DriftScreen } from "./screens/Drift.tsx";
import { ProjectScreen } from "./screens/Project.tsx";
import { ThemeScreen } from "./screens/Theme.tsx";

const SCREENS: { id: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "theme", label: "테마 편집", icon: PaletteIcon },
  { id: "components", label: "컴포넌트", icon: ComponentsIcon },
  { id: "pages", label: "페이지", icon: PagesIcon },
  { id: "drift", label: "Drift", icon: DriftIcon },
  { id: "project", label: "프로젝트 탐색", icon: FolderIcon },
  { id: "changes", label: "변경사항", icon: HistoryIcon },
];

// When the changes screen was last opened, per browser: newer changes show as a badge on the rail.
const SEEN_KEY = "pottery.changes.seen";
const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};

// `#components/<story id>`: the first segment is the screen, the rest belongs to that screen.
const fromHash = () => {
  const id = location.hash.slice(1).split("/")[0];
  return SCREENS.some((s) => s.id === id) ? id : "theme";
};

export function App() {
  const [screen, setScreen] = useState(fromHash);
  const [state, setState] = useState<DashboardState | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string | undefined>();
  const [unseen, setUnseen] = useState(0);

  const countChanges = useCallback(() => {
    api.changes().then(
      (r) => {
        const seen = readSeen();
        setUnseen(r.entries.filter((e) => e.at > seen).length);
      },
      () => undefined,
    );
  }, []);
  useEffect(() => {
    countChanges();
    window.addEventListener(CHANGED_EVENT, countChanges);
    return () => window.removeEventListener(CHANGED_EVENT, countChanges);
  }, [countChanges]);
  useEffect(() => {
    if (screen !== "changes") return;
    try {
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {
      // Without storage the badge simply counts again after a reload.
    }
    setUnseen(0);
  }, [screen, unseen]);

  const refresh = useCallback(() => {
    api.state().then(
      (s) => {
        setState(s);
        setVersion((v) => v + 1);
      },
      (e: Error) => setError(e.message),
    );
  }, []);
  useEffect(refresh, [refresh]);
  useEffect(() => {
    if (location.hash.slice(1).split("/")[0] !== screen) location.hash = screen;
  }, [screen]);
  useEffect(() => {
    const onHash = () => setScreen(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <TooltipProvider>
      <div className="app">
        <nav className="rail" aria-label="화면">
          <Hint content={state ? `Pottery · ${state.project.name}` : "Pottery"} side="right">
            <span className="rail-logo">
              <Logo />
            </span>
          </Hint>
          {SCREENS.map(({ id, label, icon: Icon }) => (
            <Hint key={id} content={label} side="right">
              <button className="rail-button" aria-label={id === "changes" && unseen ? `${label} ${unseen}개 새로 있음` : label} aria-current={screen === id ? "page" : undefined} onClick={() => setScreen(id)}>
                <Icon />
                {id === "changes" && unseen > 0 && <span className="rail-badge">{unseen > 99 ? "99+" : unseen}</span>}
              </button>
            </Hint>
          ))}
          {state && (
            <Hint
              content={`프로젝트 ${state.project.name} · 원본 ${state.system.dir.split(/[\\/]/).slice(-2).join("/")} · 컴포넌트 ${state.components.length}개 설치`}
              side="right"
            >
              <span className="rail-button rail-foot" tabIndex={0} aria-label="프로젝트 정보">
                <InfoIcon />
              </span>
            </Hint>
          )}
        </nav>
        <main className="main">
          {error && <div className="notice error">{error}</div>}
          {notice && (
            <div className="toast" role="status">
              {notice}
            </div>
          )}
          {!state && !error && <p className="muted pad">불러오는 중…</p>}
          {state && screen === "theme" && (
            <ThemeScreen
              key={version}
              state={state}
              onApplied={(message) => {
                if (message) setNotice(message);
                refresh();
              }}
            />
          )}
          {state && screen === "components" && <ComponentsScreen key={version} state={state} />}
          {state && screen === "pages" && <PagesScreen key={version} state={state} />}
          {state && screen === "drift" && (
            <div className="pad">
              <DriftScreen root={state.project.root} onChanged={refresh} />
            </div>
          )}
          {state && screen === "project" && <ProjectScreen key={version} state={state} />}
          {state && screen === "changes" && <ChangesScreen state={state} onChanged={refresh} />}
        </main>
      </div>
    </TooltipProvider>
  );
}
