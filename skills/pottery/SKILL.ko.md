<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# Pottery

> 취향이 아니라 근거: 값은 토큰에서, 부품은 레지스트리에서, 예외는 누군가 가리킬 수 있는 규칙에서 온다.

쓰는 때: pottery.config.ts가 있는 프로젝트나 Pottery 디자인 시스템 저장소에서 UI 코드를 쓰거나 고칠 때. 프로젝트의 컴포넌트, 토큰, Drift 규칙에 근거해 작업하고, 프로젝트의 검사로 마친다.

## 시작

세션마다 한 번 `pottery info --json --brief`로 프로젝트 정보를 읽는다. 세션에 이미 그 출력이 있으면(SessionStart 훅이 넣어 준다) 건너뛴다.

- `schema`가 1이 아니거나 `skills`의 항목이 `outdated`이면: 이 스킬은 다른 CLI 버전에 맞춰 쓰였다. 그렇다고 말하고 `pottery skills update`를 권한 뒤 조심해서 진행한다.
- `config`가 null이면: 디자인 시스템 안이다. 컴포넌트는 여기서 고치고, `rules.verify`에는 이 저장소의 검사가 있다.
- `components.available`은 있는 것, `components.installed`는 이 프로젝트에 설치된 것이다. `modified` 파일은 팀이 고친 것이다.
- `tokens.namespaces`에는 모든 토큰 이름과 쓰는 형식(`write`, 역할이 이름에 담긴 토큰은 `writeFor`)이 있다.
- `rules.verify`는 마치기 전에 실행할 명령이다.

하나를 찾을 때는 `pottery find <단어>`를 쓴다(영어·한국어). 디자인 값을 토큰에 대응할 때는 `pottery find --value 16px`를 쓴다. 디자인 시스템에 있는 컴포넌트의 `spec.md`에는 언제 쓰는지, 어떤 변형이 어떤 일에 맞는지, 상태, 자리마다의 토큰이 있다.

## 규칙

- **P1** 쓰기 전에 찾는다. 컴포넌트를 만들기 전에 `pottery find <하는 일>`로 찾는다. 설치돼 있으면 `config.components.alias`로 가져온다. 있지만 설치되지 않았으면 `pottery add <이름>`. 레지스트리에 맞는 부품이 없으면 멈춘다. `pottery-extend`에 따라 선택지를 보여 주고 사용자에게 묻는다.
- **P2** 컴포넌트를 쓰기 전에 스펙을 읽고, 스펙이 그 일에 맞다고 한 변형, 크기, prop을 고른다. 맞는 변형이 없으면 하나를 다시 꾸미지 말고 그렇다고 말한다.
- **P3** 디자인 시스템 컴포넌트의 `className`은 배치(margin, 너비, flex·grid 항목, 위치)만 한다(Drift `layout-only-classname`). 모양은 prop과 변형이 정하고, 내부는 컴포넌트의 것이다(Drift `no-reach-in-selectors`).
- **P4** 색, 간격, 모서리, 글자 크기, 그림자, 시간은 토큰이다. 디자인 값은 `pottery find --value`로 토큰을 찾는다. `p-[13px]`, `#2f6fed`, `duration-[250ms]` 같은 임의값이나 `var(--palette-neutral-90)` 같은 프리미티브를 쓰지 않는다. 공유 토큰의 값을 비교해 달라는 요청에는 토큰 이름과 영향을 받는 화면을 밝힌다. 디자인 시스템의 토큰 원본과 대시보드의 테마 화면에서 변경을 미리 보는 방법을 안내한다. 목업이나 스크린샷에도 임의값을 넣지 않는다.
- **P5** 호출하는 자리에서 `dark:` 색으로 테마를 가르지 않는다(Drift `no-theme-overrides`). 토큰이 이미 라이트와 다크를 바꾼다.
- **P6** `rules.rawHtml`에 있는 요소는 원시 요소가 아니라 디자인 시스템 컴포넌트를 쓴다.
- **P7** 한 화면을 바꾸려고 `config.components.dir`의 설치된 컴포넌트 파일을 고치지 않는다. 모든 화면에 필요한 변경은 디자인 시스템에서 한다. 사용자에게 알린다.
- **P8** 스토리와 예제 페이지는 `config.locales`에 두 언어가 있으면 `sample({ en, ko })`로 문구를 쓴다. 제품 화면은 프로젝트의 i18n을 따르고, 없으면 문구를 쓰기 전에 어떤 언어로 출시하는지 묻는다.
- **P9** 마지막 수정 뒤에 `rules.verify`의 명령과, UI를 바꿨다면 `pottery verify --changed`를 돌려 마치고, 나온 문제를 고친다. 결과는 명령과 그 실행의 요약 줄을 그대로 옮겨 보고한다(`pottery verify --changed`: `9 errors, 7 warnings`). 기억하거나 직접 센 숫자는 쓰지 않는다. 실행하지 못한 검사는 그대로 말한다.

## 마치기 전에

| 찾을 것 | 고치는 법 |
| --- | --- |
| 클래스의 `-[`, `[#`. `style={{…}}`나 CSS의 `px`, `#`, `ms`, `rgb(` | `pottery find --value <값>`이 찾은 토큰 (P4) |
| `var(--palette-` | 같은 값의 시맨틱 토큰 (P4) |
| 디자인 시스템 컴포넌트에 붙은 색, 테두리, 모서리, 그림자, 글자, 안쪽 여백 클래스 | 스펙이 말하는 prop이나 변형. 배치만 남긴다 (P3) |
| 색 클래스 앞의 `dark:` | 지운다 (P5) |
| `<button`, `<input`, `<select`, `<textarea`, `<dialog` | 디자인 시스템 컴포넌트 (P6) |
| `config.components.dir` 안의 변경 | 되돌리고 디자인 시스템에 제안한다 (P7) |
| 한 언어로만 쓴 스토리·예제 문구 | `sample({ en, ko })` (P8) |
| 마지막 수정 뒤에 `pottery check`를 안 돌림 | 돌리고 나온 문제를 고친다 (P9) |
| 마지막 수정 뒤의 실행에서 옮기지 않은 검사 결과가 보고에 있음 | 다시 돌리고 요약 줄을 옮긴다 (P9) |
