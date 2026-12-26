import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import { api, type DashboardState } from "./api.ts";
import { useChanges } from "./changes.ts";
import { Hint, TooltipProvider } from "./controls.tsx";
import { ScreenBoundary } from "./ErrorBoundary.tsx";
import { LOCALES, useLocale, type Messages } from "./i18n.tsx";
import { CleanupIcon, ComponentsIcon, DriftIcon, FolderIcon, HistoryIcon, InfoIcon, Logo, PagesIcon, PaletteIcon } from "./icons.tsx";
import { ThemeScreen } from "./screens/Theme.tsx";

const PagesScreen = lazy(() => import("./screens/Pages.tsx").then(m => ({ default: m.PagesScreen })));
const ChangesScreen = lazy(() => import("./screens/Changes.tsx").then(m => ({ default: m.ChangesScreen })));
const ComponentsScreen = lazy(() => import("./screens/Components.tsx").then(m => ({ default: m.ComponentsScreen })));
const DriftScreen = lazy(() => import("./screens/Drift.tsx").then(m => ({ default: m.DriftScreen })));
const CleanupScreen = lazy(() => import("./screens/Cleanup.tsx").then(m => ({ default: m.CleanupScreen })));
const ProjectScreen = lazy(() => import("./screens/Project.tsx").then(m => ({ default: m.ProjectScreen })));

type ScreenId = keyof Messages["app"]["screens"];
const SCREENS: { id: ScreenId; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "theme", icon: PaletteIcon },
  { id: "components", icon: ComponentsIcon },
  { id: "pages", icon: PagesIcon },
  { id: "drift", icon: DriftIcon },
  { id: "cleanup", icon: CleanupIcon },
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

  // Responses can arrive after navigation. Never remount another screen and lose its draft.
  const latestLoad = useRef(0);
  const reload = useCallback(() => {
    const load = ++latestLoad.current;
    api.state().then(
      (s) => {
        if (load !== latestLoad.current) return;
        setError(undefined);
        setState(s);
      },
      (e: Error) => { if (load === latestLoad.current) setError(e.message); },
    );
  }, []);
  useEffect(reload, [reload]);
  // After a language switch, reload the state without remounting: unsaved theme edits survive, and the
  // screens that show server-written text (Drift findings) are keyed by locale below and fetch again.
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (locale === previousLocale.current) return;
    previousLocale.current = locale;
    reload();
  }, [locale, reload]);
  // pottery.config.ts is edited outside the dashboard: coming back to the window reloads the state (no
  // remount, so unsaved edits survive) and shows a config that failed to load.
  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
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
          <Suspense fallback={<p className="muted pad" role="status">{t.app.loading}</p>}>
          {state && screen === "theme" && (
            <ThemeScreen
              state={state}
              onDraft={setDraft}
              onApplied={(message) => {
                if (message) setNotice(message);
                reload();
              }}
              // The file changed under the user: load the new hash and values but keep their edits on screen.
              onConflict={reload}
            />
          )}
          {state && screen === "components" && (
            <ComponentsScreen
              state={state}
              onDraft={setDraft}
              onApplied={(message) => {
                setNotice(message);
                reload();
              }}
              onConflict={reload}
            />
          )}
          {state && screen === "pages" && <PagesScreen state={state} />}
          {state && screen === "drift" && (
            <div className="pad">
              <DriftScreen key={locale} root={state.project.root} onChanged={reload} />
            </div>
          )}
          {state && screen === "cleanup" && <CleanupScreen key={locale} root={state.project.root} onChanged={reload} />}
          {state && screen === "project" && <ProjectScreen key={locale} state={state} />}
          {state && screen === "changes" && <ChangesScreen state={state} onChanged={reload} />}
          </Suspense>
          </ScreenBoundary>
        </main>
      </div>
    </TooltipProvider>
  );
}
