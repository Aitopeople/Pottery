export const en = {
  screens: {
    theme: "Theme",
    components: "Components",
    pages: "Pages",
    drift: "Drift",
    cleanup: "Component cleanup",
    project: "Project",
    changes: "Changes",
  },
  newChanges: (label: string, n: number) => `${label}, ${n} new`,
  projectInfo: "Project info",
  projectSummary: (project: string, system: string, installed: number) =>
    `Project ${project} · Source ${system} · ${installed} ${installed === 1 ? "component" : "components"} installed`,
  screensLabel: "Screens",
  loading: "Loading…",
  language: "Language",
  switchLanguage: (to: string) => `Switch to ${to}`,
  screenError: (screen: string, message: string) => `Something went wrong while drawing ${screen}: ${message}`,
  retry: "Try again",
};

export const ko: typeof en = {
  screens: {
    theme: "테마 편집",
    components: "컴포넌트",
    pages: "페이지",
    drift: "Drift",
    cleanup: "컴포넌트 정리",
    project: "프로젝트 탐색",
    changes: "변경사항",
  },
  newChanges: (label, n) => `${label} ${n}개 새로 있음`,
  projectInfo: "프로젝트 정보",
  projectSummary: (project, system, installed) => `프로젝트 ${project} · 원본 ${system} · 컴포넌트 ${installed}개 설치`,
  screensLabel: "화면",
  loading: "불러오는 중…",
  language: "언어",
  switchLanguage: (to) => `${to}로 전환`,
  screenError: (screen, message) => `${screen} 화면을 그리다 오류가 났다: ${message}`,
  retry: "다시 시도",
};
