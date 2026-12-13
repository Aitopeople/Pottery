import { useCallback, useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import { api, type DashboardState } from "./api.ts";
import { useChanges } from "./changes.ts";
import { Hint, TooltipProvider } from "./controls.tsx";
import { ScreenBoundary } from "./ErrorBoundary.tsx";
import { LOCALES, useLocale, type Messages } from "./i18n.tsx";
import { ComponentsIcon, DriftIcon, FolderIcon, HistoryIcon, InfoIcon, Logo, PagesIcon, PaletteIcon } from "./icons.tsx";
import { PagesScreen } from "./screens/Pages.tsx";
import { ChangesScreen } from "./screens/Changes.tsx";
import { ComponentsScreen } from "./screens/Components.tsx";
import { DriftScreen } from "./screens/Drift.tsx";
import { ProjectScreen } from "./screens/Project.tsx";
import { ThemeScreen } from "./screens/Theme.tsx";

type ScreenId = keyof Messages["app"]["screens"];
const SCREENS: { id: ScreenId; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "theme", icon: PaletteIcon },
  { id: "components", icon: ComponentsIcon },
  { id: "pages", icon: PagesIcon },
  { id: "drift", icon: DriftIcon },
  { id: "project", icon: FolderIcon },
  { id: "changes", icon: HistoryIcon },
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
const fromHash = (): ScreenId => {
  const id = location.hash.slice(1).split("/")[0];
  return SCREENS.find((s) => s.id === id)?.id ?? "theme";
};

export function App() {
  const { locale, t, setLocale } = useLocale();
  const [screen, setScreen] = useState(fromHash);
  const [draft, setDraft] = useState<"clean" | "dirty" | "saving">("clean");
  const canLeave = useCallback(() => draft === "clean" || (draft === "dirty" && window.confirm(t.components.leaveScreen)), [draft, t]);
  const [state, setState] = useState<DashboardState | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string | undefined>();
  // The same list the changes screen shows: one request serves both.
  const changes = useChanges().data;
  const [seen, setSeen] = useState(readSeen);
  const unseen = changes?.entries.filter((e) => e.at > seen).length ?? 0;
  useEffect(() => {
    if (screen !== "changes") return;
    const now = new Date().toISOString();
    try {
      localStorage.setItem(SEEN_KEY, now);
    } catch {
      // Without storage the badge simply counts again after a reload.
    }
    setSeen(now);
  }, [screen, changes]);

  /**
   * Reload the dashboard state. `remount` starts the open screen fresh (after a write it made); without
   * it the screen keeps its own state, such as unsaved edits the user still has to reconcile.
   */
  const reload = useCallback((remount: boolean) => {
    api.state().then(
      (s) => {
        setState(s);
        if (remount) setVersion((v) => v + 1);
      },
      (e: Error) => setError(e.message),
    );
  }, []);
  const refresh = useCallback(() => reload(true), [reload]);
  useEffect(refresh, [refresh]);
  // After a language switch, reload the state without remounting: unsaved theme edits survive, and the
  // screens that show server-written text (Drift findings) are keyed by locale below and fetch again.
  const firstLocale = useRef(locale);
  useEffect(() => {
    if (locale !== firstLocale.current) reload(false);
  }, [locale, reload]);
  // pottery.config.ts is edited outside the dashboard: coming back to the window reloads the state (no
  // remount, so unsaved edits survive) and shows a config that failed to load.
  useEffect(() => {
    const onFocus = () => reload(false);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reload]);
  const next = LOCALES.find((l) => l.id !== locale)!;
  useEffect(() => {
    if (location.hash.slice(1).split("/")[0] !== screen) location.hash = screen;
  }, [screen]);
  useEffect(() => {
    const onHash = (event: HashChangeEvent) => {
      const next = fromHash();
      if (next === screen) return;
      if (canLeave()) setScreen(next);
      else history.replaceState(history.state, "", event.oldURL);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [screen, canLeave]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <TooltipProvider>
      <div className="app">
        <nav className="rail" aria-label={t.app.screensLabel}>
          <Hint content={state ? `Pottery · ${state.project.name}` : "Pottery"} side="right">
            <span className="rail-logo">
              <Logo />
            </span>
          </Hint>
          {SCREENS.map(({ id, icon: Icon }) => {
            const label = t.app.screens[id];
            return (
              <Hint key={id} content={label} side="right">
                <button className="rail-button" aria-label={id === "changes" && unseen ? t.app.newChanges(label, unseen) : label} aria-current={screen === id ? "page" : undefined} onClick={() => { if (id !== screen && canLeave()) setScreen(id); }}>
                  <Icon />
                  {id === "changes" && unseen > 0 && <span className="rail-badge">{unseen > 99 ? "99+" : unseen}</span>}
                </button>
              </Hint>
            );
          })}
          <Hint content={`${t.app.language}: ${LOCALES.find((l) => l.id === locale)!.label}`} side="right">
            <button className="rail-button rail-foot rail-lang" aria-label={t.app.switchLanguage(next.label)} onClick={() => setLocale(next.id)}>
              {locale.toUpperCase()}
            </button>
          </Hint>
          {state && (
            <Hint content={t.app.projectSummary(state.project.name, state.system.dir.split(/[\\/]/).slice(-2).join("/"), state.components.length)} side="right">
              <span className="rail-button rail-info" tabIndex={0} aria-label={t.app.projectInfo}>
                <InfoIcon />
              </span>
            </Hint>
          )}
        </nav>
        <main className="main">
          {error && <div className="notice error">{error}</div>}
          {state?.configError && (
            <div className="notice error" role="alert">
              {state.configError}
            </div>
          )}
          {notice && (
            <div className="toast" role="status">
              {notice}
            </div>
          )}
          {!state && !error && <p className="muted pad">{t.app.loading}</p>}
          {/* Keyed by screen: moving to another screen clears an error, so one broken screen never blanks the rest. */}
          <ScreenBoundary key={screen} name={t.app.screens[screen]}>
          {state && screen === "theme" && (
            <ThemeScreen
              key={version}
              state={state}
              onDraft={setDraft}
              onApplied={(message) => {
                if (message) setNotice(message);
                reload(false);
              }}
              // The file changed under the user: load the new hash and values but keep their edits on screen.
              onConflict={() => reload(false)}
            />
          )}
          {state && screen === "components" && (
            <ComponentsScreen
              key={version}
              state={state}
              onDraft={setDraft}
              onApplied={(message) => {
                setNotice(message);
                reload(false);
              }}
              onConflict={() => reload(false)}
            />
          )}
          {state && screen === "pages" && <PagesScreen key={version} state={state} />}
          {state && screen === "drift" && (
            <div className="pad">
              <DriftScreen key={locale} root={state.project.root} onChanged={refresh} />
            </div>
          )}
          {state && screen === "project" && <ProjectScreen key={`${version}-${locale}`} state={state} />}
          {state && screen === "changes" && <ChangesScreen state={state} onChanged={refresh} />}
          </ScreenBoundary>
        </main>
      </div>
    </TooltipProvider>
  );
}
