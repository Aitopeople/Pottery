import type { CoreMessages } from "./en.js";

export const ko: CoreMessages = {
  drift: {
    arbitraryValue: (cls, category) => `임의값 ${cls}: ${category} 값은 토큰으로 써야 한다`,
    spacingShadowsContainer: (cls, name, prefix) => `${cls}: Tailwind는 이 이름을 spacing.${name}으로 해석한다. 컨테이너 너비면 ${prefix}-(--container-${name})를 쓴다`,
    deprecatedToken: (path, replacement) => `폐기 예정 토큰 ${path}${replacement ? ` (대체: ${replacement})` : ""}`,
    offThemeUtility: (cls) => `${cls}: 팀 토큰에 없는 유틸리티라 스타일이 생성되지 않는다`,
    primitiveVar: (subject) => `${subject}: Primitive 변수를 직접 참조한다. Semantic 토큰을 쓴다`,
    unknownVar: (subject) => `${subject}: 토큰 원본에 없는 변수다`,
    deprecatedVar: (subject) => `${subject}: 폐기 예정 토큰이다`,
    parseError: (message) => `구문 오류로 이 파일을 검사하지 못했다: ${message}`,
    fixedTokenOverride: (prop, token) => `${prop}: 고정 토큰(${token})은 제품에서 재정의할 수 없다. extendable 토큰이나 Component 토큰을 쓴다`,
    hardcoded: (subject, value) => `${subject}: ${value} — 토큰 필수 속성에 값을 직접 썼다`,
    dynamicClass: "클래스를 정적으로 확정할 수 없다",
    dynamicStyle: (key) => `style.${key}: 값을 정적으로 확정할 수 없다`,
    rawHtml: (name) => `<${name}>: 디자인 시스템 컴포넌트가 있는 원시 요소다`,
  },
  report: {
    status: { exception: "예외", baseline: "기존" },
    recommended: "추천",
    candidate: "후보",
    reason: { current: "현재 값 일치", previous: "이전 값 일치", nearest: "가장 가까운 값" },
    changesTo: (from, to) => `, 적용하면 ${from} → ${to}`,
    invalidException: (until) => `예외 주석이 무효다: ${until !== undefined ? `만료됨(${until})` : "사유가 없다"}`,
    summary: (s) => `${s.files}개 파일 검사 · error ${s.errors} · warn ${s.warnings} · 기존(기준선) ${s.baseline} · 예외 ${s.exceptions} · 검토 후보 ${s.review}`,
  },
  source: {
    unreadable: (message) => `파일에 구문 오류가 있어 읽지 못했다: ${message}. 에디터에서 고친 뒤 다시 선택한다.`,
    notWritten: (message) => `파일에 구문 오류가 있어 고치지 않았다: ${message}. 에디터에서 고친 뒤 다시 시도한다.`,
    elementNotFound: (line, column) => `${line}:${column}에서 JSX 요소를 찾지 못했다. 파일이 바뀌었으면 다시 선택한다.`,
    elementMismatch: (line, column, expected, actual) => `${line}:${column}의 요소가 ${expected}이 아니라 ${actual}이다. 다시 선택한다.`,
    computedChildren: "children이 코드에서 계산된다. 소스에서 직접 고친다.",
    computedProp: (key, code) => `${key}는 코드에서 계산된다 (${code}). 소스에서 직접 고친다.`,
    storyNotFound: (story) => `예제 ${story}를 객체로 찾지 못했다.`,
    argsNotLiteral: "args가 객체 리터럴이 아니다. 소스에서 직접 고친다.",
    computedArg: (key) => `args.${key}는 코드에서 계산된다. 소스에서 직접 고친다.`,
  },
  install: {
    noImplementation: (impl) => `${impl} 구현 미제공`,
    ownFile: "같은 이름의 직접 만든 파일이 있어 설치하지 않았다 (--overwrite로 덮어쓴다)",
    teamEdited: (base) => `팀이 고친 파일이라 덮어쓰지 않았다. 설치 당시 원본(${base})과 비교하거나, --overwrite로 덮어쓴다`,
  },
};
