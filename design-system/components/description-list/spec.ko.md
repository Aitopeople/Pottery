# Description list

안쪽 그리드는 gridClassName, 바깥 컨테이너는 className으로 꾸민다. gridClassName에 grid-cols 유틸리티를 지정하면 자동 열 전환을 해제한다.

항목과 그 값. 한 레코드의 필드를 고치지 않고 읽게 보여 준다. 회원의 이메일, 등급, 가입일 같은 것이다. 목록 자체의 폭이 넉넉해지면 1열에서 2열이 된다.

## 사용자가 정하는 내용

이름과 값, 순서, 값이 없을 때의 표현을 정한다. 반복 레코드를 열별로 비교하면 Table을 쓴다.

## 사용

- 상세 페이지나 옆 패널에서 레코드가 무엇인지 보여 줄 때 쓴다. 항목 몇 개에서 열두 개쯤, 항목마다 값이 하나다.
- 항목은 짧은 명사("이메일", "가입일")로 쓰고, 값은 사람이 읽는 형태로 쓴다. 숫자, 금액, 날짜는 `@/lib/format`으로 쓴다.
- 입력되지 않은 값에는 아무것도 넘기지 않는다. 대시가 보이고 "Not provided"로 읽힌다. "N/A"나 "-"를 직접 쓰지 않는다.
- 반 줄로는 읽기 어려운 긴 값(주소, 메모)에는 `span="full"`.
- 보기 전까지 가려야 하는 개인정보 값에는 값 자리에 MaskedValue를 둔다.
- 사람이 고치는 값(폼), 비교하거나 정렬하는 행(표), 핵심 숫자(Stat)에는 쓰지 않는다.

## 변형

- `auto` — `columns="auto"`, 기본값. 1열이다가 목록 자체의 폭이 `container.md`(48rem)에 이르면 2열. 뷰포트가 아니라 목록이 받은 공간을 따른다 → `Default`
- `one-column` — `columns={1}`: 언제나 한 줄에 하나. 좁은 카드나 위아래로 읽어야 좋은 값에 쓴다 → `OneColumn`
- `full-span` — 항목에 `span="full"`: 2열일 때 한 줄 전체를 차지한다 → `FullSpan`

## 좁은 화면

폭이 부족하면 긴 값을 이름 아래에 둔다. 줄바꿈이나 행 생략에도 각 이름과 값의 관계를 유지한다.

## 상태

- `default` — 항목 아래에 값, 1열이나 2열 → `Default`
- `empty-value` — 값이 `null`, `undefined`, `""`이면 `color.fg.subtle` 대시가 보이고 "Not provided"로 읽힌다. `0`은 값이므로 그대로 보인다 → `EmptyValue`
- `long-values` — 긴 이메일, 띄어쓰기 없는 긴 한국어 이름, 열 자리 금액이 자기 열 안에서 줄바꿈된다 → `LongValues`
- DescriptionList에는 상호작용 상태가 없다.

## 접근성

- 역할: `<dl>`이다. 항목마다 `<div>` 안에 `<dt>`(항목)와 `<dd>`(값)가 있어 스크린 리더가 항목과 그 정의를 알린다. 화면 순서가 읽는 순서다. 줄을 가로로 읽고 다음 줄로 내려간다.
- 빈 값의 대시는 `aria-hidden`이고 값은 `labels.empty`("Not provided")로 읽힌다.
- 키보드: 자체 동작은 없다. 값 안의 컨트롤(MaskedValue의 버튼)은 자기 동작을 그대로 가진다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("입력되지 않음"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 열 사이 `component.description-list.column-gap` (`spacing.xl`), 줄 사이 `component.description-list.row-gap` (`spacing.md`), 항목과 값 사이 `spacing.3xs`.
- 항목은 `text.label-sm` `color.fg.subtle`, 값은 `text.body-sm` `color.fg.default`.

```pottery-rules
{
  "DescriptionList": { "gap": "component.description-list.row-gap", "column-gap": "component.description-list.column-gap" },
  "DescriptionItem": { "gap": "spacing.3xs" }
}
```
