import { useCallback, useEffect, useState } from "react";
import { api, type DashboardState } from "./api.ts";
import { PreviewFrame } from "./PreviewFrame.tsx";
import { DriftScreen } from "./screens/Drift.tsx";
import { ProjectScreen } from "./screens/Project.tsx";
import { TokensScreen } from "./screens/Tokens.tsx";

const SCREENS = [
  { id: "tokens", label: "토큰 편집" },
  { id: "preview", label: "컴포넌트 미리보기" },
  { id: "drift", label: "Drift" },
  { id: "project", label: "프로젝트 탐색" },
] as const;
type ScreenId = (typeof SCREENS)[number]["id"];

export function App() {
  const [screen, setScreen] = useState<ScreenId>(() => (location.hash.slice(1) as ScreenId) || "tokens");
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
    if (location.hash.slice(1) !== screen) location.hash = screen;
  }, [screen]);
  useEffect(() => {
    const onHash = () => {
      const id = location.hash.slice(1) as ScreenId;
      if (SCREENS.some((s) => s.id === id)) setScreen(id);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <strong>Pottery</strong>
          {state && <span className="muted">{state.project.name}</span>}
        </div>
        <nav>
          {SCREENS.map((s) => (
            <button key={s.id} aria-current={screen === s.id ? "page" : undefined} onClick={() => setScreen(s.id)}>
              {s.label}
            </button>
          ))}
        </nav>
        {state && (
          <div className="sidebar-foot muted">
            <div>원본: {state.system.dir.split(/[\\/]/).slice(-2).join("/")}</div>
            <div>컴포넌트 {state.components.length}개 설치</div>
          </div>
        )}
      </aside>
      <main className="main">
        {error && <div className="notice error">{error}</div>}
        {notice && (
          <div className="notice ok" role="status">
            {notice}{" "}
            <button className="link" onClick={() => setNotice(undefined)}>
              닫기
            </button>
          </div>
        )}
        {!state && !error && <p className="muted">불러오는 중…</p>}
        {state && screen === "tokens" && (
          <TokensScreen
            key={version}
            state={state}
            onApplied={(message) => {
              if (message) setNotice(message);
              refresh();
            }}
          />
        )}
        {state && screen === "preview" && (
          <div className="single">
            <header className="panel-head">
              <h2>컴포넌트 미리보기</h2>
            </header>
            <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} />
          </div>
        )}
        {state && screen === "drift" && <DriftScreen root={state.project.root} onChanged={refresh} />}
        {state && screen === "project" && <ProjectScreen key={version} state={state} />}
      </main>
    </div>
  );
}
