import { useCallback, useEffect, useState, type ComponentType, type SVGProps } from "react";
import { api, type DashboardState } from "./api.ts";
import { Hint, TooltipProvider } from "./controls.tsx";
import { ComponentsIcon, DriftIcon, FolderIcon, InfoIcon, Logo, PaletteIcon } from "./icons.tsx";
import { ComponentsScreen } from "./screens/Components.tsx";
import { DriftScreen } from "./screens/Drift.tsx";
import { ProjectScreen } from "./screens/Project.tsx";
import { ThemeScreen } from "./screens/Theme.tsx";

const SCREENS: { id: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "theme", label: "테마 편집", icon: PaletteIcon },
  { id: "components", label: "컴포넌트", icon: ComponentsIcon },
  { id: "drift", label: "Drift", icon: DriftIcon },
  { id: "project", label: "프로젝트 탐색", icon: FolderIcon },
];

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
              <button className="rail-button" aria-label={label} aria-current={screen === id ? "page" : undefined} onClick={() => setScreen(id)}>
                <Icon />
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
          {state && screen === "drift" && (
            <div className="pad">
              <DriftScreen root={state.project.root} onChanged={refresh} />
            </div>
          )}
          {state && screen === "project" && (
            <div className="pad">
              <ProjectScreen key={version} state={state} />
            </div>
          )}
        </main>
      </div>
    </TooltipProvider>
  );
}
