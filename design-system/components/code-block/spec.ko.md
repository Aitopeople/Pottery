# Code Block

언어 표시와 복사 버튼이 있는 코드나 명령 블록.

## 사용자가 정하는 내용

원문, 언어와 복사 동작을 정한다. 문장 안의 코드는 Typography를 쓴다.

## 사용

- 에이전트가 제안한 코드나 명령, 또는 사용자가 복사해서 실행할 조각을 보여 줄 때 쓴다.
- 줄바꿈은 그대로 두고, 긴 줄은 접지 않고 가로로 스크롤한다.
- `language`를 주면 블록에 이름(`bash`, `tsx`)이 붙는다. 없으면 머리글에 `code`라고 쓴다. 문법 강조는 없다.
- 문장 속 짧은 명령이나 키 이름에는 쓰지 않는다. Typography의 `Code`를, 키 이름에는 Kbd를 쓴다.

## 변형

없음. 머리글의 이름은 `language`로 정한다.

## 좁은 화면

긴 줄은 키보드로 이동 가능한 가로 영역 안에 둔다. 복사할 때 표시용 줄바꿈은 제외한다.

## 상태

- `default` — 언어와 `Copy` 버튼이 있는 머리글 아래에 코드 → `Default`
- `focus-visible` — 키보드로 복사 버튼에 포커스했을 때의 포커스 링 → `FocusVisible`
- `long-line` — 블록보다 긴 줄. 코드 영역이 가로로 스크롤되고 탭 순서에 들어간다 → `LongLine`
- 복사하면 버튼이 1.5초 동안 `Copied`였다가 `Copy`로 돌아온다. 클립보드가 거절하면(안전하지 않은 출처, 권한 거부) 대신 `color.danger.fg`로 `Couldn't copy`가 보인다. 둘 다 클립보드에 달린 상태라 스토리가 없다.
- 복사 버튼에 hover하면 `color.surface.muted`로 채워지고 글자가 `color.fg.default`로 진해진다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: `<figure>`이고, `<figcaption>`에 언어와 복사 버튼이 있다. 코드는 `<pre><code>`. 화면에 보이지 않는 `role="status"` 영역이 `Copied`나 `Couldn't copy`를 읽어 준다.
- 키보드: `Tab`으로 복사 버튼에 가고, `Enter`와 `Space`로 코드를 클립보드에 복사한다. 줄이 블록보다 길면 다음 `Tab`으로 코드 영역에 가고, 화살표 키로 스크롤한다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 스크롤되는 코드 영역에는 같은 링이 안쪽 2px에 그려진다. 복사한 뒤에도 포커스는 버튼에 남는다.
- 이름: 버튼의 보이는 레이블 `Copy`, 복사한 뒤에는 `Copied`. 결과는 status 영역으로도 읽힌다. 스크롤되는 코드 영역은 "<언어> code"(언어가 없으면 "Code")라는 이름의 `role="region"`이다. figure의 이름은 캡션(언어와 버튼 텍스트)에서 온다.
- 내장 문구: 영어가 기본이다(`Copy`, `Copied`, `Couldn't copy`, 코드 영역의 이름). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ copy: "복사", copied: "복사됨", copyFailed: "복사 실패", region: (language) => (language ? `${language} 코드` : "코드") }} ``
- `autoFocus`를 주면 마운트할 때 복사 버튼에 포커스한다. `language`가 없으면 머리글에 `labels.noLanguage`("code")가 보인다.

## 간격

- 복사 버튼의 최소 너비와 높이는 `spacing.lg`(기본 24px)다.
- 머리글 패딩은 좌우 `spacing.sm`, 위아래 `spacing.2xs`이고, 아래에 `color.line.default` 구분선이 있다.
- 코드 영역 패딩은 `spacing.sm`, 글꼴은 `font.mono`, 크기는 `text.body-sm`.
- 복사 버튼 패딩은 좌우 `spacing.xs`, 위아래 `spacing.3xs`, 모서리는 `radius.sm`.
- 블록은 `radius.md`, `color.line.default` 테두리, `color.surface.subtle` 배경.

```pottery-rules
{
  "CodeBlock": { "padding": "spacing.sm" }
}
```
