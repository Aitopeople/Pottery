# Marker

에이전트 답변 속 출처 번호. 누르면 출처로 간다.

## 사용자가 정하는 내용

인용 순서와 출처 이름, 이동할 위치를 정한다. 독립 이동에는 일반 링크를 쓴다.

## 사용

- 에이전트 답변의 근거를, 그 근거가 뒷받침하는 문장 끝에 번호로 단다. 번호는 출처 목록의 순서와 같다.
- `href`(출처, 또는 출처 목록의 해당 항목)와 `title`(출처 이름)을 꼭 준다.
- 개수나 상태 표시에는 쓰지 않는다. Badge를 쓴다. 일반적인 본문 속 링크에도 쓰지 않는다. 텍스트 링크를 쓴다.

## 변형

없음. 모양은 하나다. 작은 `color.primary.subtle` 알약 안에 `color.primary.fg` 번호.

## 좁은 화면

근거가 되는 문장 가까이에 둔다. 이웃한 인용을 키보드와 터치로 각각 선택할 수 있어야 한다.

## 상태

- `default` — 문장 안에 놓인 모습 → `InText`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- hover하면 알약이 `color.primary`로 차고 번호가 `color.on-primary`로 바뀐다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 네이티브 `<a>`. `href`가 있으면 링크다. `href`가 없으면 링크도 아니고 포커스도 받지 않는다.
- 키보드: `Tab`은 읽는 순서대로 각 Marker에 간다. `Enter`로 링크를 따라간다. 버튼이 아니라 링크라서 `Space`로는 동작하지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: `Source {index}: {title}`(`title`이 없으면 `Source {index}`)이 기본으로 붙어, 화면 낭독기가 숫자만 읽지 않는다. 보이는 번호도 이름에 들어 있다. `title`은 브라우저 기본 툴팁으로도 보인다.
- 내장 문구: 이름은 영어가 기본이다("Source 1: <title>"). 제품 언어로 `aria-label`을 넘기고 번호는 그 안에 남긴다. 예: `aria-label="출처 1: 물류센터 출고 기록"`
- `autoFocus`를 주면 마운트할 때 Marker에 포커스한다. React는 폼 컨트롤에만 자동 포커스하므로 Marker가 직접 한다.

## 간격

- 출처 링크의 최소 너비와 높이는 `spacing.lg`(기본 24px)다.
- 주변 글자와의 좌우 마진은 `spacing.3xs`, 좌우 패딩도 `spacing.3xs`.
- 모양은 `radius.max` 알약, 번호는 `text.label-sm`.

```pottery-rules
{
  "Marker": { "padding": "spacing.3xs", "margin": "spacing.3xs" }
}
```
