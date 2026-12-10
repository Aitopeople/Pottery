import type { CoreMessages } from "./en.js";

export const ko: CoreMessages = {
  drift: {
    arbitraryValue: (cls, category) => `임의값 ${cls}: ${category} 값은 토큰으로 써야 한다`,
    bareValue: (cls, value, category) => `${cls}: Tailwind는 이 숫자를 ${value} 그대로 쓴다. ${category} 값은 토큰으로 써야 한다`,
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
    transitionAll: (subject) =>
      `${subject}: 레이아웃·페인트 속성까지 모든 속성을 애니메이션한다. 바뀌는 속성만 적는다. 예: transition-[opacity,scale] 또는 transition-property: opacity, scale`,
    rawHtml: (name) => `<${name}>: 디자인 시스템 컴포넌트가 있는 원시 요소다`,
    layoutOnlyClassName: (cls, element, source) =>
      `${cls}: ${element}의 모양을 바꾼다. className은 여백·크기·위치처럼 배치에만 쓴다. prop이나 variant를 쓰거나 ${source}에 추가한다`,
    themeOverride: (cls) => `${cls}: 다크 모드에서만 색을 바꾼다. 토큰은 light-dark()로 라이트·다크를 이미 전환한다. 두 값을 가진 Semantic 토큰을 쓴다`,
    reachIn: (cls, element, source) => `${cls}: ${element}의 내부를 밖에서 꾸민다. 내부는 컴포넌트가 맡는다. prop이나 variant를 쓰거나 ${source}에 추가한다`,
    iconButtonLabel: (element, empty) =>
      `<${element}>: 아이콘만 있고 접근 가능한 이름이 없다${empty ? ` (${empty}가 비어 있다)` : ""}. aria-label을 주거나 아이콘 옆에 글자(보이는 글자나 sr-only)를 둔다`,
    missingPart: (element, parts, props) =>
      `<${element}>에 필수 부품 ${parts.map((p) => `<${p}>`).join(", ")}이(가) 없다${props.length ? `. 추가하거나, 부품이 맞지 않으면 ${props.join(" 또는 ")}를 준다` : ""}`,
    copyTerm: (found, use, why) => `"${found}" 대신 쓸 것: ${use}. ${why}`,
    copyRegister: (text, register) =>
      register === "haeyo"
        ? `"${text}"은(는) 합니다체로 끝난다. 이 디자인 시스템은 해요체로 쓴다 (copy.json ko.register)`
        : `"${text}"은(는) 해요체로 끝난다. 이 디자인 시스템은 합니다체로 쓴다 (copy.json ko.register)`,
    hardcodedJosa: (particle, pair) =>
      `넣은 값 뒤에 "${particle}"을(를) 직접 붙였다. 맞는 조사는 값의 끝소리에 달려 있다. @/lib/format의 josa(값, "${pair}")를 쓴다`,
    localeFreeMoney: () => "값 뒤에 금액 단위를 직접 붙였다. @/lib/format의 formatMoney()를 쓴다",
    localeFreeDate: () => "날짜를 부분에서 직접 조립했다. @/lib/format의 formatDate()나 formatDateTime()을 쓴다",
    localeFreeCall: (name) => `로캘 없는 ${name}()는 화면이 아니라 브라우저 언어를 따른다. 로캘을 넘기거나 @/lib/format을 쓴다`,
    experimentalComponent: (name) => `${name}은(는) experimental이다: API와 모양이 어느 릴리스에서든 바뀔 수 있다`,
    deprecatedComponent: (name) => `${name}은(는) 폐기 예정이다: 제거되기 전에 대체 컴포넌트로 옮긴다`,
    fillerCopy: (text) => `"${text}"은(는) 채움 문구다. 이 화면에 필요한 말을 쓰거나, sample({ en, ko })에 실제 같은 문구를 쓴다`,
    emojiIcon: (emoji, element) =>
      `<${element}>의 "${emoji}"이(가) 아이콘 노릇을 한다. 스크린 리더가 이모지 이름을 읽고, 플랫폼마다 모양이 다르다. lucide-react 아이콘에 aria-hidden을 주어 쓰거나 뺀다`,
    inventedMetric: (text) => `"${text}"은(는) 아무도 재지 않은 수치를 내세운다. 제품이 하는 일을 쓰거나, 출처를 밝히고 수치는 데이터에서 넘긴다`,
    formattedNumberProp: (component, prop, shown, hint) =>
      `${component}의 ${prop}에 형식을 입힌 문자열(${shown})을 넘겼다. 원시 숫자${hint?.value !== undefined ? `(${prop}={${hint.value}})` : ""}를 넘기고 ${
        hint ? `format="${hint.format}"를 준다` : `format("number", "compact", "currency", "percent" 중 하나)을 준다`
      }. ${component}이(가) @/lib/format으로 화면 언어에 맞게 쓴다`,
  },
  report: {
    status: { exception: "예외", baseline: "기존" },
    recommended: "추천",
    candidate: "후보",
    removeClass: "클래스 삭제",
    reason: { current: "현재 값 일치", previous: "이전 값 일치", nearest: "가장 가까운 값", replacement: "지정된 대체 토큰", spec: "컴포넌트 스펙이 정한 토큰", similar: "비슷한 이름", "same-primitive": "같은 원색을 쓰는 토큰", "already-applied": "컴포넌트가 이미 이 토큰을 적용함" },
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
  maturity: {
    unknownComponent: (names) => `없는 컴포넌트: ${names}`,
    missingOwner: "registry-item.json: meta.owner가 비어 있다",
    missingExports: "registry-item.json: meta.exports가 비어 있다",
    missingTokens: "registry-item.json: meta.tokens가 없다 (토큰을 쓰지 않는 컴포넌트는 []로 적는다)",
    unknownTokens: (list) => `registry-item.json: meta.tokens에 없는 토큰이 있다: ${list}`,
    unlistedTokens: (list) => `registry-item.json: 소스가 쓰는 토큰이 meta.tokens에 없다: ${list}`,
    missingKoDescription: "registry-item.json: i18n.ko.description이 없다",
    missingFile: (file) => `${file}이 없다`,
    missingSection: (file, heading) => `${file}: "## ${heading}" 절이 없다`,
    missingRulesBlock: (file) => `${file}: 간격 절에 \`\`\`pottery-rules 블록이 없다`,
    badRulesBlock: (file, error) => `${file}: pottery-rules 블록이 JSON 객체가 아니다 (${error})`,
    noListedStates: (file) => `${file}: 상태 절에 적힌 상태가 없다 (\`이름\`으로 시작하는 항목)`,
    languagesDisagree: (kind, en, ko) => `spec.md와 spec.ko.md의 ${kind} 목록이 다르다: [${en}] / [${ko}]`,
    missingStories: "스토리 파일이 없다",
    missingStory: (story, item) => `\`${item}\`의 스토리 ${story}가 없다`,
    missingKeyboardTest: (file) => `상호작용 컴포넌트인데 ${file}이 없다 (키보드 상호작용 테스트 필요)`,
    noKeyboardInteraction: (file) => `${file}에 키보드 상호작용(user.keyboard / user.tab)이 없다`,
    missingWhenNot: (file, heading) => `${file}: "## ${heading}" 절이 없다`,
    notTaggedImmersive: (file) => `${file}: "immersive" 태그가 붙은 스토리가 없다 (기본 내보내기에 tags: ["immersive"])`,
    missingReducedStory: (file) => `${file}: 동작 줄이기 스토리(ReducedMotion이라는 내보내기)가 없다`,
    reducedStoryNotReduced: (file) => `${file}: ReducedMotion 스토리가 data-motion="reduce" 아래에서 렌더되지 않는다`,
    missingScrollStory: (file) => `${file}: 스크롤을 읽는 레시피인데 flow에 { scroll: … } 단계가 있는 스토리가 없다`,
    badMetaTier: "registry-item.json: meta.effect.tier가 없거나 T0, T1, T2, T3 중 하나가 아니다",
    noSourceTier: (files) => `${files}: defineEffect가 tier를 선언하지 않는다`,
    tierMismatch: (file, source, meta) => `${file}은 tier ${source}를 선언하는데 meta.effect.tier는 ${meta}이다`,
    reviewPending: "디자인 리뷰 대기",
    badDesignReview: 'registry-item.json: meta.reviews.design에는 "by"와 YYYY-MM-DD 형식의 "date"가 있어야 한다 (MATURITY.md 참고)',
    notApplicable: "라이브러리 항목이라 컴포넌트 기준을 적용하지 않는다",
    readyForBeta: (names) => `experimental이면서 기계 기준을 모두 통과(디자인 리뷰 후 승격): ${names}`,
    summary: (s) =>
      `컴포넌트 ${s.total}개 · experimental ${s.byMaturity.experimental} · beta ${s.byMaturity.beta} · stable ${s.byMaturity.stable} · deprecated ${s.byMaturity.deprecated} · 기준 모두 통과 ${s.ready} · 기준 미달 beta/stable ${s.blocking} · 디자인 리뷰 대기 ${s.reviewPending}`,
    immersiveSummary: (s) => `효과·레시피 ${s.total}개 · 기준 모두 통과 ${s.ready} · 자기 단계 기준 미달 ${s.blocking}`,
  },
  install: {
    noImplementation: (impl) => `${impl} 구현 미제공`,
    ownFile: "같은 이름의 직접 만든 파일이 있어 설치하지 않았다 (--overwrite로 덮어쓴다)",
    teamEdited: (base) => `팀이 고친 파일이라 덮어쓰지 않았다. 설치 당시 원본(${base})과 비교하거나, --overwrite로 덮어쓴다`,
  },
};
