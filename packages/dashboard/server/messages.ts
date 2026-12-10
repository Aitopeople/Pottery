import { getLocale, type Locale } from "@ptry/core";

const en = {
  noSourceLocation: "The selected element has no source location. Select it again",
  designSystemPath: (path: string) => `Design system/${path}`,
  none: "(none)",
  defaultValue: "(default)",
  removedDefault: "(removed · default)",
  contrastBlocked: "Some tokens are below the contrast requirement, so nothing was applied",
  overridesChanged: "overrides.json changed while you were editing. Review it again against the latest content",
  tokenChangeTitle: (label: string) => `Changed ${label}`,
  tokensChangeTitle: (n: number) => `Changed ${n} tokens`,
  elementNotInSource: "The selected element was not found in the source. If the file changed, select it again",
  storyNotFound: (story: string) => `Story ${story} was not found`,
  propsChangeTitle: (component: string, props: string) => `Changed ${component} ${props}`,
  nothingToUndo: "There is no save to undo",
  notInWorkingChanges: "This file is not in the list of uncommitted changes",
  notTokenChange: "Not a token change",
  lineMissing: "Line not found. The file has changed",
  textNotOnLine: (text: string, line: number) => `${text} is not on line ${line}. The file has changed`,
  portInUse: (port: number) => `Port ${port} is already in use. Check whether pottery dev is already running, or pass another port with --port`,
  /** Logged by pottery dev when the project's config file changes. */
  configReloaded: (file: string) => `${file} changed: restarted the preview server`,
  configReloadFailed: (file: string, message: string) => `${file} could not be loaded, so the preview keeps the previous settings: ${message}`,
  previewRestartFailed: (message: string) => `Could not restart the preview server: ${message}`,
  history: {
    notFound: "Change not found",
    alreadyReverted: "Already reverted",
    outsideProject: (file: string) => `${file} is outside the project, so it was not reverted`,
    changedSince: (file: string) => `${file} changed again after this change, so it was not reverted`,
  },
  /** Page entries in the story list: `Screens/orders › list`, and the default export's name. */
  pagesSection: "Screens",
  defaultExport: "Default",
  /** Text the preview iframe shows itself; sent to it as JSON, chosen by the `lang` query parameter. */
  runtime: {
    storyNotFound: "Story not found: ",
    pageNotFound: "Page not found: ",
    notComponent: "Not a component: ",
    items: "items",
    clearSelection: "Clear selection",
    notDevReact: "The preview's React is not in development mode, so edits cannot be shown live.",
  },
  /** Reasons in `pottery verify` findings. */
  verify: {
    wheelStuck: (at: number, max: number) => `the page did not move under the wheel at ${at}px of ${max}px: something takes the wheel input (scroll hijack)`,
    keyStuck: (key: string, at: number, max: number) => `${key} did not move the page at ${at}px of ${max}px: keyboard scrolling is blocked`,
  },
};

type Widen<T> = T extends string ? string : T extends (...args: infer A) => infer R ? (...args: A) => R : { [K in keyof T]: Widen<T[K]> };
export type ServerMessages = Widen<typeof en>;

const ko: ServerMessages = {
  noSourceLocation: "선택한 요소에 소스 위치가 없다. 다시 선택한다",
  designSystemPath: (path) => `디자인 시스템/${path}`,
  none: "(없음)",
  defaultValue: "(기본값)",
  removedDefault: "(삭제 · 기본값)",
  contrastBlocked: "대비 기준 미달 토큰이 있어 Apply하지 않았다",
  overridesChanged: "overrides.json이 편집 중에 바뀌었다. 최신 내용으로 다시 검토한다",
  tokenChangeTitle: (label) => `${label} 변경`,
  tokensChangeTitle: (n) => `토큰 ${n}개 변경`,
  elementNotInSource: "선택한 요소를 소스에서 찾지 못했다. 파일이 바뀌었으면 다시 선택한다",
  storyNotFound: (story) => `예제 ${story}를 찾지 못했다`,
  propsChangeTitle: (component, props) => `${component} ${props} 변경`,
  nothingToUndo: "되돌릴 저장이 없다",
  notInWorkingChanges: "커밋 안 된 변경 목록에 없는 파일이다",
  notTokenChange: "토큰 변경 기록이 아니다",
  lineMissing: "줄을 찾을 수 없다. 파일이 바뀌었다",
  textNotOnLine: (text, line) => `${text}이(가) ${line}번째 줄에 없다. 파일이 바뀌었다`,
  portInUse: (port) => `포트 ${port}를 이미 다른 프로세스가 쓰고 있다. pottery dev가 이미 떠 있는지 확인하거나 --port로 다른 포트를 준다`,
  configReloaded: (file) => `${file}이(가) 바뀌어 미리보기 서버를 다시 시작했다`,
  configReloadFailed: (file, message) => `${file}을(를) 불러오지 못해 미리보기는 이전 설정을 유지한다: ${message}`,
  previewRestartFailed: (message) => `미리보기 서버를 다시 시작하지 못했다: ${message}`,
  history: {
    notFound: "변경 기록을 찾지 못했다",
    alreadyReverted: "이미 되돌렸다",
    outsideProject: (file) => `${file}은 프로젝트 밖이라 되돌리지 않는다`,
    changedSince: (file) => `${file}이 이 변경 뒤에 다시 바뀌어 되돌리지 않았다`,
  },
  pagesSection: "화면",
  defaultExport: "기본",
  runtime: {
    storyNotFound: "예제를 찾을 수 없다: ",
    pageNotFound: "페이지를 찾을 수 없다: ",
    notComponent: "컴포넌트가 아니다: ",
    items: "개",
    clearSelection: "선택 해제",
    notDevReact: "미리보기의 React가 개발 모드가 아니라 바로 반영할 수 없다.",
  },
  verify: {
    wheelStuck: (at, max) => `휠을 굴려도 화면이 움직이지 않았다(${max}px 중 ${at}px): 무언가가 휠 입력을 가로챈다(스크롤 하이재킹)`,
    keyStuck: (key, at, max) => `${key}를 눌러도 화면이 움직이지 않았다(${max}px 중 ${at}px): 키보드 스크롤이 막혀 있다`,
  },
};

export const catalogs: Record<Locale, ServerMessages> = { en, ko };

export const t = (): ServerMessages => catalogs[getLocale()];
