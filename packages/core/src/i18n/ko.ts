import type { CoreMessages } from "./en.js";
import { josa } from "./josa.js";

export const ko: CoreMessages = {
  files: {
    changed: file => `저장이 끝나기 전에 ${file} 파일이 바뀌었습니다. 내용을 확인한 뒤 다시 시도하세요.`,
    duplicate: file => `${file} 파일에 변경이 중복되었습니다.`,
    incomplete: (reason, files) => `${reason} 안전하게 복구하지 못한 파일을 확인하세요. ${files}`,
  },
  drift: {
    arbitraryValue: (cls, category) => `임의값 ${cls}: ${category} 값이 공용 토큰 범위 밖에 있다`,
    bareValue: (cls, value, category) => `${cls}: Tailwind는 이 숫자를 ${value} 그대로 쓴다. ${category} 값이 공용 토큰 범위 밖에 있다`,
    spacingShadowsContainer: (cls, name, prefix) => `${cls}: ${josa(`spacing.${name}`, "과/와")} 컨테이너 이름이 겹친다. 실제 너비를 확인하고 컨테이너 너비면 ${josa(`${prefix}-(--container-${name})`, "을/를")} 쓴다`,
    deprecatedToken: (path, replacement) => `폐기 예정 토큰 ${path}${replacement ? ` (대체: ${replacement})` : ""}`,
    offThemeUtility: (cls) => `${cls}: 검사한 테마에서 일치하는 토큰을 찾지 못했다. 이름을 확인하거나 제품의 @theme에 선언한다`,
    noCss: (cls, variable) => `${cls}: 검사한 테마에 ${josa(variable, "이/가")} 없어 CSS가 만들어지지 않는다. 테마에 있는 이름을 쓰거나 제품의 @theme에 선언한다`,
    pageOnly: (cls) => `${cls}: 표현 화면에서만 쓰는 Tailwind 기본값이다. 여기서는 토큰을 쓰고, 브랜드를 보여 주는 화면이면 surfaces.marketing에 적는다`,
    primitiveVar: (subject) => `${subject}: Primitive 변수를 직접 참조한다. Semantic 토큰을 쓴다`,
    unknownVar: (subject) => `${subject}: 토큰 원본에 없는 변수다`,
    deprecatedVar: (subject) => `${subject}: 폐기 예정 토큰이다`,
    parseError: (message) => `구문 오류로 이 파일을 검사하지 못했다: ${message}`,
    fixedTokenOverride: (prop, token) => `${prop}: 고정 토큰(${token})은 제품 스타일시트에서 재정의할 수 없다. 값은 pottery/theme.json이나 디자인 시스템에서 바꾸고, 새 이름은 @theme에 선언한다`,
    hardcoded: (subject, value) => `${subject}: ${value} — 직접 쓴 값이다. 공용 토큰이 적합한지 확인한다`,
    embeddedColor: (subject, value) => `${subject}: ${value} — 값 안에 색을 직접 썼다. 색 토큰을 쓴다`,
    pageColor: (name, value) => `${name}: ${value} — 이 페이지의 색이다. pottery/themes/<이름>.json에 적고 페이지 루트에 data-page-theme을 단다. 빌드가 대비를 확인하고 메뉴와 대화창에도 적용된다`,
    gridSpan: (at, span, columns) => `${at}에서 GridItem이 ${columns}열 중 ${span}칸을 차지한다. 암시적 열이 생기지 않게 해당 구간의 span을 지정한다.`,
    gridDynamic: "실제 화면에서 base, md, lg별 Grid 열 수와 GridItem의 span을 대조한다.",
    dynamicClass: "클래스를 정적으로 확정할 수 없다",
    dynamicStyle: (key) => `style.${key}: 값을 정적으로 확정할 수 없다`,
    transitionAll: (subject) =>
      `${subject}: 레이아웃·페인트 속성까지 모든 속성을 애니메이션한다. 바뀌는 속성만 적는다. 예: transition-[opacity,scale] 또는 transition-property: opacity, scale`,
    rawHtml: (name) => `<${name}>: 디자인 시스템 컴포넌트가 있는 원시 요소다`,
    layoutOnlyClassName: (cls, element, source) =>
      `${cls} 클래스가 ${element}의 모양을 바꾼다. 공유할 스타일이라면 ${source}의 속성과 변형을 확인한다.`,
    lookNeedsImportant: (cls, element) =>
      `${element}의 ${cls} 클래스는 적용되지 않을 수 있다. 순서와 관계없이 컴포넌트의 클래스가 이기기도 한다. 이 화면의 모양이 적용되도록 ${cls}!로 쓴다`,
    themeOverride: (cls) => `${cls}: 다크 모드에서만 색을 바꾼다. 토큰은 light-dark()로 라이트·다크를 이미 전환한다. 두 값을 가진 Semantic 토큰을 쓴다`,
    reachIn: (cls, element, source) => `${cls} 클래스가 ${element}의 내부를 밖에서 꾸민다. ${source}의 속성과 변형을 확인한다.`,
    iconButtonLabel: (element, empty) =>
      `<${element}>: 아이콘만 있고 접근 가능한 이름이 없다${empty ? ` (${josa(empty, "이/가")} 비어 있다)` : ""}. aria-label을 주거나 아이콘 옆에 글자(보이는 글자나 sr-only)를 둔다`,
    missingPart: (element, parts, props) =>
      `<${element}>에 필수 부품 ${josa(parts.map((p) => `<${p}>`).join(", "), "이/가")} 없다${props.length ? `. 추가하거나, 부품이 맞지 않으면 ${josa(props.join(" 또는 "), "을/를")} 준다` : ""}`,
    copyTerm: (found, use, why) => `"${found}" 대신 쓸 것: ${use}. ${why}`,
    copyRegister: (text, register) =>
      register === "haeyo"
        ? `${josa(`"${text}"`, "은/는")} 합니다체로 끝난다. 이 디자인 시스템은 해요체로 쓴다 (copy.json ko.register)`
        : `${josa(`"${text}"`, "은/는")} 해요체로 끝난다. 이 디자인 시스템은 합니다체로 쓴다 (copy.json ko.register)`,
    hardcodedJosa: (particle, pair) =>
      `넣은 값 뒤에 ${josa(`"${particle}"`, "을/를")} 직접 붙였다. 맞는 조사는 값의 끝소리에 달려 있다. @/lib/format의 josa(값, "${pair}")를 쓴다`,
    localeFreeMoney: () => "값 뒤에 금액 단위를 직접 붙였다. @/lib/format의 formatMoney()를 쓴다",
    localeFreeDate: () => "날짜를 부분에서 직접 조립했다. @/lib/format의 formatDate()나 formatDateTime()을 쓴다",
    localeFreeCall: (name) => `로캘 없는 ${josa(`${name}()`, "은/는")} 화면이 아니라 브라우저 언어를 따른다. 로캘을 넘기거나 @/lib/format을 쓴다`,
    experimentalComponent: (name) => `${josa(name, "은/는")} experimental이다: API와 모양이 어느 릴리스에서든 바뀔 수 있다`,
    experimentalComponents: (names) =>
      `설치한 항목 ${names.length}개가 experimental이다: API와 모양이 어느 릴리스에서든 바뀔 수 있다 (${names.slice(0, 8).join(", ")}${names.length > 8 ? ` 외 ${names.length - 8}개` : ""})`,
    deprecatedComponent: (name) => `${josa(name, "은/는")} 폐기 예정이다: 제거되기 전에 대체 컴포넌트로 옮긴다`,
    fillerCopy: (text) => `${josa(`"${text}"`, "은/는")} 채움 문구다. 이 화면에 필요한 말을 쓰거나, sample({ en, ko })에 실제 같은 문구를 쓴다`,
    emojiIcon: (emoji, element) =>
      `<${element}>의 "${emoji}" 이모지가 아이콘 노릇을 한다. 스크린 리더가 이모지 이름을 읽고, 플랫폼마다 모양이 다르다. lucide-react 아이콘에 aria-hidden을 주어 쓰거나 뺀다`,
    inventedMetric: (text) => `${josa(`"${text}"`, "은/는")} 아무도 재지 않은 수치를 내세운다. 제품이 하는 일을 쓰거나, 출처를 밝히고 수치는 데이터에서 넘긴다`,
    formattedNumberProp: (component, prop, shown, hint) =>
      `${component}의 ${prop}에 형식을 입힌 문자열(${shown})을 넘겼다. 원시 숫자${hint?.value !== undefined ? `(${prop}={${hint.value}})` : ""}를 넘기고 ${
        hint ? `${josa(`format="${hint.format}"`, "을/를")} 준다` : `format("number", "compact", "currency", "percent" 중 하나)을 준다`
      }. ${josa(component, "이/가")} @/lib/format으로 화면 언어에 맞게 쓴다`,
    immersiveImport: (source) =>
      `${source}: 이 프로젝트의 Drift 규칙은 외부 애니메이션·3D 엔진을 쓰지 않는다. 셰이더는 @/lib/effects(EffectCanvas, defineEffect)로 그리고 DOM은 CSS나 motion 레시피로 움직이거나, immersive-import를 끈다`,
    rawWebgl: (kind) =>
      `@/lib/effects 밖의 getContext("${kind}"): 따로 만든 컨텍스트는 예산, 포스터, 컨텍스트 복구, 모션 줄이기를 모두 건너뛴다. 카탈로그 효과는 EffectCanvas에 쓰고, 새 효과는 defineEffect로, 페이지만의 그림은 art-stage 레시피로 그린다`,
    effectColorLiteral: (element, prop, value) =>
      `<${element}> ${prop}: ${josa(`"${value}"`, "은/는")} 색 리터럴이다. 효과 색은 토큰 변수(--color-…)로 줘야 테마와 다크 모드를 따른다`,
    effectRemoteAsset: (element, prop, url) =>
      `<${element}> ${josa(prop, "이/가")} 다른 출처의 ${josa(url, "을/를")} 불러온다. 효과는 실행 중에 아무것도 가져오지 않는다. 파일을 프로젝트에 두고 로컬 경로를 쓰거나 poster="tokens"를 쓴다`,
    scrollHiddenBase: (hiding, marker) =>
      `${josa(hiding, "이/가")} ${josa(marker, "으로/로")} 스크롤 때 드러날 요소를 기본 스타일에서 숨긴다. JS가 없거나 스크롤 타임라인이 없는 브라우저에서는 계속 숨어 있다. 숨김은 keyframe의 from에만 둔다(scroll-reveal 레시피가 그렇게 한다)`,
    animationTimelineOrder: () => "animation-timeline 뒤의 animation shorthand가 타임라인을 auto로 되돌린다. shorthand를 먼저 쓰고 animation-timeline을 그 뒤에 쓴다",
    animationTimelineClasses: (shorthand, timeline) =>
      `${josa(shorthand, "과/와")} ${josa(timeline, "을/를")} 한 요소에 썼다. 둘의 순서는 Tailwind가 정하고, animation shorthand는 animation-timeline을 되돌린다. 둘을 한 @utility에 shorthand부터 쓴다`,
    nonPassiveScrollListener: (event, why) =>
      `${event} ${why === "passive" ? "리스너가 passive: false다" : "핸들러가 preventDefault()를 부른다"}. 키보드, 터치, 보조기술이 기대는 기본 스크롤을 붙잡거나 막는다. passive로 듣고 스크롤은 막지 않는다`,
    splitWithoutSrText: (element) =>
      `<${element}>: 글자를 aria-hidden 조각으로 나눴는데 옆에 sr-only 원문이 없어 스크린 리더가 아무것도 읽지 않는다. 조각 옆에 <span className="sr-only">전체 문장</span>을 둔다`,
    canvasUnlabeled: () =>
      `<canvas>에 aria-hidden도, role="img"와 레이블도 없어 보조기술에 이름 없는 그래픽으로 보인다. 장식이면 aria-hidden을, 의미가 있으면 role="img"와 aria-label을 준다(EffectCanvas는 label로 이렇게 한다)`,
    cursorHidden: (text) => `${josa(text, "이/가")} 시스템 커서를 숨긴다. 사용자가 포인터를 잃고, 화면 확대기도 커서를 따라간다. 커서는 두고 필요하면 효과를 그 옆에 그린다`,
    globalSideEffect: (target, kind) =>
      kind === "handler"
        ? `${target} = …: 페이지에 하나뿐인 ${target.split(".").pop()} 핸들러를 덮어쓰고 컴포넌트가 사라진 뒤에도 남는다. addEventListener로 달고 cleanup에서 뗀다`
        : `${target}: 컴포넌트가 페이지 전체의 스타일을 바꿔, 언마운트 뒤에도 남고 다른 컴포넌트와 부딪친다. 요소에 스타일을 주거나 디자인 시스템 오버레이를 쓴다(다이얼로그는 스크롤 잠금을 스스로 한다)`,
    effectHiddenByOpacity: (element) => `<${element}> opacity={0}은 매 프레임 그대로 그린다. visible={false}를 쓴다. 비용이 없고 마스크로도 계속 쓸 수 있다`,
    effectNesting: (element) =>
      `${josa(`<${element}>`, "이/가")} 쌓기의 맨 아래에서 자식을 감싼다. 아래에 아무것도 없으니 자식을 앞쪽 형제로 꺼내도 그림이 같고 트리가 한 겹으로 읽힌다. 형제로 꺼낸다`,
    effectBudgetCost: (cost, max) => `이 EffectCanvas의 레이어 비용이 ${cost}이다(T1 = 1, T2 = 3, T3 = 5). 캔버스 한도는 ${max}이다. 레이어를 빼거나 등급이 낮은 효과를 고른다`,
    effectBudgetT2: (element) => `${josa(`<${element}>`, "은/는")} 한 EffectCanvas의 두 번째 T2 레이어다. 뷰포트 하나에 T2는 하나다. 여기는 T1 효과를 쓰거나 페이지 아래쪽 다른 캔버스로 옮긴다`,
    effectBudgetT3: (element) => `${josa(`<${element}>`, "은/는")} 이 파일의 두 번째 T3 레이어다. 페이지에 T3는 하나다`,
    sceneInApp: (what, why) =>
      `${josa(what, "은/는")} 마케팅 화면(랜딩, 제품, 캠페인 페이지)용인데 여기는 앱 화면이다(${why}). 앱 화면에는 상태 변화 모션만 쓴다`,
    appPathReason: "drift.appPaths 아래",
    appTemplateReason: (template) => `${template} 템플릿으로 만든 화면`,
    scrollStyleRead: (fn, where) =>
      `${where === "raf" ? "requestAnimationFrame 콜백" : "스크롤 핸들러"} 안의 ${josa(`${fn}()`, "이/가")} 매 프레임 레이아웃을 강제한다. 크기는 ResizeObserver나 IntersectionObserver로 바뀔 때만 재고, 프레임마다는 scrollY만 읽는다`,
    motionConfigReduced: (source) =>
      `${josa(source, "을/를")} 쓰는데 프로젝트 어디에도 <PotteryMotionConfig>(또는 reducedMotion을 준 MotionConfig)가 없어 Motion이 모션 줄이기를 무시한다. 앱을 @/lib/motion의 PotteryMotionConfig로 감싼다`,
    scrollLinkedMotionValue: (prop, value) =>
      `${prop}: ${josa(value, "이/가")} 스크롤에 따라 움직이는데 모션 줄이기 분기가 없어 줄이기를 켜도 움직인다. @/lib/motion의 useReducedMotionPreference()를 읽고 그때는 멈춘 값을 준다`,
    pointerEffectUngated: (event) =>
      `${josa(event, "이/가")} (pointer: fine)이나 pointerType 확인 없이 포인터를 따라 무언가를 움직인다. 터치에서는 탭할 때마다 튄다. matchMedia("(hover: hover) and (pointer: fine)")로 막는다`,
    naiveTextSplit: (expr) =>
      `${josa(expr, "은/는")} 글자를 UTF-16 단위로 자른다. 이모지, 국기, 결합 문자가 깨진다. Intl.Segmenter(granularity "grapheme" 또는 "word")를 쓴다`,
    rafWithoutCleanup: () =>
      "이 effect가 requestAnimationFrame 루프를 시작하는데 cleanup에서 cancelAnimationFrame을 부르지 않아 언마운트 뒤에도 돈다. id를 두었다가 cleanup에서 취소한다",
  },
  report: {
    status: { exception: "예외", baseline: "기존" },
    recommended: "추천",
    candidate: "후보",
    removeClass: "클래스 삭제",
    reason: { current: "현재 값 일치", previous: "이전 값 일치", nearest: "가장 가까운 값", replacement: "지정된 대체 토큰", spec: "컴포넌트 스펙이 정한 토큰", similar: "비슷한 이름", "same-primitive": "같은 원색을 쓰는 토큰", "already-applied": "컴포넌트가 이미 이 토큰을 적용함" },
    changesTo: (from, to) => `, 적용하면 ${from} → ${to}`,
    invalidException: (until) => `예외 주석이 무효다: ${until !== undefined ? `만료됨(${until})` : "사유가 없다"}`,
    ruleOverrides: "pottery.config.ts에서 바꾼 규칙 단계",
    marketing: (files) => `${files}개 파일은 표현 화면으로 검사했다: 크기, 여백, 모서리, 그림자, 시간은 화면이 정하고, 직접 쓴 색은 경고다. drift.rules에서 단계를 정한 규칙은 그 단계를 따른다`,
    summary: (s) => `${s.files}개 파일 검사 · error ${s.errors} · warn ${s.warnings} · 기존(기준선) ${s.baseline} · 예외 ${s.exceptions} · 검토 후보 ${s.review}`,
  },
  source: {
    unreadable: (message) => `파일에 구문 오류가 있어 읽지 못했다: ${message}. 에디터에서 고친 뒤 다시 선택한다.`,
    notWritten: (message) => `파일에 구문 오류가 있어 고치지 않았다: ${message}. 에디터에서 고친 뒤 다시 시도한다.`,
    elementNotFound: (line, column) => `${line}:${column}에서 JSX 요소를 찾지 못했다. 파일이 바뀌었으면 다시 선택한다.`,
    elementMismatch: (line, column, expected, actual) => `${line}:${column}의 요소가 ${josa(expected, "이/가")} 아니라 ${actual}이다. 다시 선택한다.`,
    computedChildren: "children이 코드에서 계산된다. 소스에서 직접 고친다.",
    computedProp: (key, code) => `${josa(key, "은/는")} 코드에서 계산된다 (${code}). 소스에서 직접 고친다.`,
    storyNotFound: (story) => `예제 ${josa(story, "을/를")} 객체로 찾지 못했다.`,
    argsNotLiteral: "args가 객체 리터럴이 아니다. 소스에서 직접 고친다.",
    computedArg: (key) => `${josa(`args.${key}`, "은/는")} 코드에서 계산된다. 소스에서 직접 고친다.`,
  },
  maturity: {
    unknownComponent: (names) => `없는 컴포넌트: ${names}`,
    missingOwner: "registry-item.json: meta.owner가 비어 있다",
    missingExports: "registry-item.json: meta.exports가 비어 있다",
    missingTokens: "registry-item.json: meta.tokens가 없다 (토큰을 쓰지 않는 컴포넌트는 []로 적는다)",
    unknownTokens: (list) => `registry-item.json: meta.tokens에 없는 토큰이 있다: ${list}`,
    unlistedTokens: (list) => `registry-item.json: 소스가 쓰는 토큰이 meta.tokens에 없다: ${list}`,
    missingKoDescription: "registry-item.json: i18n.ko.description이 없다",
    missingFile: (file) => `${josa(file, "이/가")} 없다`,
    missingSection: (file, heading) => `${file}: "## ${heading}" 절이 없다`,
    missingRulesBlock: (file) => `${file}: 간격 절에 \`\`\`pottery-rules 블록이 없다`,
    badRulesBlock: (file, error) => `${file}: pottery-rules 블록이 JSON 객체가 아니다 (${error})`,
    noListedStates: (file) => `${file}: 상태 절에 적힌 상태가 없다 (\`이름\`으로 시작하는 항목)`,
    languagesDisagree: (kind, en, ko) => `spec.md와 spec.ko.md의 ${kind} 목록이 다르다: [${en}] / [${ko}]`,
    missingStories: "스토리 파일이 없다",
    missingStory: (story, item) => `\`${item}\`의 스토리 ${josa(story, "이/가")} 없다`,
    missingKeyboardTest: (file) => `상호작용 컴포넌트인데 ${josa(file, "이/가")} 없다 (키보드 상호작용 테스트 필요)`,
    noKeyboardInteraction: (file) => `${file}에 키보드 상호작용(user.keyboard / user.tab)이 없다`,
    missingWhenNot: (file, heading) => `${file}: "## ${heading}" 절이 없다`,
    notTaggedImmersive: (file) => `${file}: "immersive" 태그가 붙은 스토리가 없다 (기본 내보내기에 tags: ["immersive"])`,
    missingReducedStory: (file) => `${file}: 동작 줄이기 스토리(ReducedMotion이라는 내보내기)가 없다`,
    reducedStoryNotReduced: (file) => `${file}: ReducedMotion 스토리가 data-motion="reduce" 아래에서 렌더되지 않는다`,
    missingScrollStory: (file) => `${file}: 스크롤을 읽는 레시피인데 flow에 { scroll: … } 단계가 있는 스토리가 없다`,
    badMetaTier: "registry-item.json: meta.effect.tier가 없거나 T0, T1, T2, T3 중 하나가 아니다",
    noSourceTier: (files) => `${files}: defineEffect가 tier를 선언하지 않는다`,
    tierMismatch: (file, source, meta) => `${josa(file, "은/는")} tier ${josa(source, "을/를")} 선언하는데 meta.effect.tier는 ${meta}이다`,
    reviewPending: "디자인 리뷰 대기",
    badDesignReview: 'registry-item.json: meta.reviews.design에는 "by"와 YYYY-MM-DD 형식의 "date"가 있어야 한다 (MATURITY.md 참고)',
    notApplicable: "라이브러리 항목이라 컴포넌트 기준을 적용하지 않는다",
    readyForBeta: (names) => `experimental이면서 기계 기준을 모두 통과(디자인 리뷰 후 승격): ${names}`,
    summary: (s) =>
      `컴포넌트 ${s.total}개 · experimental ${s.byMaturity.experimental} · beta ${s.byMaturity.beta} · stable ${s.byMaturity.stable} · deprecated ${s.byMaturity.deprecated} · 기준 모두 통과 ${s.ready} · 기준 미달 beta/stable ${s.blocking} · 디자인 리뷰 대기 ${s.reviewPending}`,
    immersiveSummary: (s) => `효과·레시피 ${s.total}개 · 기준 모두 통과 ${s.ready} · 자기 단계 기준 미달 ${s.blocking}`,
    templateLabel: (name, level) => `템플릿 ${name}${level ? ` (${level})` : ""}`,
    templateSummary: (s) => `페이지 템플릿 ${s.total}개 · 템플릿 검사 통과 ${s.passing} · 기준 미달 beta/stable ${s.blocking}`,
  },
  install: {
    conflictingModes: "--minimal과 --examples 중 하나만 선택하세요.",
    changedDuringInstall: (path) => `설치 도중 ${path} 파일이 변경됐습니다. 다시 설치하기 전에 새 계획을 확인하세요.`,
    installFailed: (reason, files, scope) => {
      const recovery = files ? "복원되지 않은 파일을 확인하세요. " + files : "설치 중 바뀐 파일을 복원했습니다.";
      const next = scope === "copy" ? "복사 위치와 의존 파일을 확인한 뒤 다시 실행하세요."
        : `${scope === "skills" ? "pottery skills" : "pottery add"} 명령에 --dry-run을 붙여 다시 확인하세요.`;
      return `설치를 중단했습니다. ${reason} ${recovery} ${next}`;
    },
    unverifiedBase: (base) => `프로젝트 수정본을 유지했다. 원본(${base})이 없거나 pottery.lock과 달라 직접 비교해야 한다.`,
    noImplementation: (impl) => `${impl} 구현 미제공`,
    ownFile: "같은 이름의 직접 만든 파일이 있어 설치하지 않았다 (--overwrite로 덮어쓴다)",
    blockedUI: "프로젝트의 컴포넌트 구현을 유지해 함께 쓰는 파일도 변경하지 않았다",
    dependencyHold: (file: string, symbol: string, caller: string) => `기존 ${file}에서 ${symbol} 항목을 확인할 수 없어 ${caller} 설치를 보류했습니다. 의존 파일을 먼저 조정한 뒤 다시 실행하세요.`,
    implementationHold: (file: string) => `${file}의 기존 구현과 새 구현을 함께 검토할 때까지 업데이트를 보류했습니다.`,
    templateConflict: (file: string) => `템플릿 업데이트를 보류했습니다. ${file}의 프로젝트 수정과 새 버전 변경을 함께 검토한 뒤 다시 실행하세요.`,
    partMoved: (file, to) =>
      `템플릿 업데이트를 보류했습니다. 프로젝트에서 수정한 ${file} 파일을 새 버전은 ${to ? `쓰지 않고 ${to} 파일을 씁니다` : "더 이상 쓰지 않습니다"}. 업데이트하려면 수정 내용을 옮겨야 합니다. --overwrite를 붙여 다시 실행하면 이 파일은 남지만 수정한 다른 파일은 새 버전으로 바뀝니다. 그다음 ${to ? `${to} 파일에` : "새 페이지의 알맞은 곳에"} 수정 내용을 옮기세요.`,
    partLeft: (file, to) =>
      `프로젝트에서 수정한 파일은 그대로 두었지만 페이지가 더 이상 쓰지 않습니다. 수정 내용을 ${to ? `${to} 파일에` : "새 페이지의 알맞은 곳에"} 옮기세요`,
    templateShared: (file: string, page: string) => `${page} 업데이트가 보류되어 ${file} 파일을 함께 사용하는 이 템플릿도 보류했습니다.`,
    templateOutside: (file: string, page: string) => `템플릿 업데이트를 보류했습니다. 같은 add 명령에 ${page}도 포함해 ${file} 파일을 함께 갱신하세요.`,
    teamEdited: (base) => `팀이 고친 파일이라 덮어쓰지 않았다. 설치 당시 원본(${base})과 비교하거나, --overwrite로 덮어쓴다`,
    copyUnknown: (name, components) => `${josa(`"${name}"`, "은/는")} 이 디자인 시스템의 컴포넌트가 아니다. 컴포넌트: ${components}`,
    copyTemplate: (name) =>
      `${josa(`"${name}"`, "은/는")} 페이지 템플릿이고, --as는 컴포넌트나 카탈로그 효과를 복사한다. 템플릿은 설치하면 제품의 페이지가 된다. ${josa(`pottery add ${name}`, "으로/로")} 설치한 뒤 페이지의 이름을 바꾸고 고친다`,
    copyRecipe: (name) => `${josa(`"${name}"`, "은/는")} 레시피이고, --as는 컴포넌트나 카탈로그 효과를 복사한다. 레시피는 설치해서 그대로 쓴다: pottery add ${name}`,
    copyEffect: (name) => `${josa(`"${name}"`, "은/는")} 카탈로그 효과다. 이렇게 복사한다: pottery add effect ${name} --as <새 이름>`,
    copyLib: (name) => `${josa(`"${name}"`, "은/는")} 컴포넌트들이 함께 쓰는 라이브러리 코드다. 일회성 컴포넌트의 출발점이 아니므로 --as로 복사하지 않는다. 설치: pottery add ${name}`,
    copyBadName: (name) => `복사본의 이름은 kebab-case로, 하는 일을 말하게 짓는다(예: status-button): ${name}`,
    copySameName: (from) => `--as에는 새 이름을 준다. ${from} 자체를 설치하려면: pottery add ${from}`,
    copyNameTaken: (name) => `${josa(`"${name}"`, "은/는")} 이미 레지스트리 항목의 이름이다. 다른 이름을 고른다. 그러지 않으면 ${josa(`\`pottery add ${name}\``, "이/가")} 두 가지를 뜻하게 된다`,
    copyNameInUse: (id, file, from) => `${josa(file, "이/가")} ${id} 이름을 이미 다른 것에 쓰고 있어 ${josa(from, "을/를")} ${josa(id, "으로/로")} 바꿀 수 없다. 복사본에 다른 이름을 고른다`,
    copyKeepsPath: (from, file) => `${josa(`"${from}"`, "은/는")} 새 이름으로 복사할 수 없다: ${file}의 이름이 컴포넌트 이름을 따르지 않아, 복사본이 원본 파일을 덮어쓰게 된다`,
    copyInTheWay: (files) => `${josa(files, "이/가")} 이미 있다. 바꾸려면 --overwrite를 준다`,
  },
};
