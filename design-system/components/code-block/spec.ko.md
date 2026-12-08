# Code Block

언어 표시와 복사 버튼이 있는 코드나 명령 블록.

## 사용

- 에이전트가 제안한 코드나 명령, 또는 사용자가 복사해서 실행할 조각을 보여 줄 때 쓴다.
- 줄바꿈은 그대로 두고, 긴 줄은 접지 않고 가로로 스크롤한다.
- `language`를 주면 블록에 이름(`bash`, `tsx`)이 붙는다. 없으면 머리글에 `code`라고 쓴다. 문법 강조는 없다.
- 문장 속 짧은 명령이나 키 이름에는 쓰지 않는다. Typography의 `Code`를, 키 이름에는 Kbd를 쓴다.

## 변형

없음. 머리글의 이름은 `language`로 정한다.

## 상태

- `default` — 언어와 `Copy` 버튼이 있는 머리글 아래에 코드 → `Default`
- `focus-visible` — 키보드로 복사 버튼에 포커스했을 때의 포커스 링 → `FocusVisible`
- 복사하면 버튼이 1.5초 동안 `Copied`였다가 `Copy`로 돌아온다. 클립보드에 달린 상태라 스토리가 없다.
- 복사 버튼에 hover하면 `color.surface.muted`로 채워지고 글자가 `color.fg.default`로 진해진다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: `<figure>`이고, `<figcaption>`에 언어와 복사 버튼이 있다. 코드는 `<pre><code>`.
- 키보드: `Tab`으로 복사 버튼에 가고, `Enter`와 `Space`로 코드를 클립보드에 복사한다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 복사한 뒤에도 포커스는 버튼에 남는다.
- 이름: 버튼의 보이는 레이블 `Copy`, 복사한 뒤에는 `Copied`. 레이블이 바뀌는 것을 라이브 영역으로 알리지는 않는다. figure의 이름은 캡션(언어와 버튼 텍스트)에서 온다.
- 내장 문구: 영어가 기본이다(`Copy`, `Copied`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ copy: "복사", copied: "복사됨" }}`
- `<pre>`는 가로로 스크롤되지만 탭 순서에 없다. 스크롤 컨테이너를 스스로 포커스할 수 있게 하는 브라우저가 아니면, 키보드 사용자는 포인터 없이 긴 줄을 스크롤할 수 없다.

## 간격

- 머리글 패딩은 좌우 `spacing.sm`, 위아래 `spacing.2xs`이고, 아래에 `color.line.default` 구분선이 있다.
- 코드 영역 패딩은 `spacing.sm`, 글꼴은 `font.mono`, 크기는 `text.body-sm`.
- 복사 버튼 패딩은 좌우 `spacing.xs`, 위아래 `spacing.3xs`, 모서리는 `radius.sm`.
- 블록은 `radius.md`, `color.line.default` 테두리, `color.surface.subtle` 배경.

```pottery-rules
{
  "CodeBlock": { "padding": "spacing.sm" }
}
```
