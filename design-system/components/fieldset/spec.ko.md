# Fieldset

주소나 결제 수단처럼 관련된 Field를 한 제목 아래 묶는다.

## 사용자가 정하는 내용

공통 질문과 그에 속한 조작을 정한다. 한 입력의 이름은 Field로 연결한다.

## 사용

- 제목이 필요한 입력 묶음에 쓴다: 배송지, 받는 분, 환불 계좌.
- 입력이 하나면 Field만으로 충분하다. 자체 제목과 동작이 있는 페이지 구역은 Fieldset이 아니라 Card나 제목 아래에 둔다.
- FieldsetLegend를 맨 앞에 둔다. 포커스가 묶음에 들어갈 때 스크린 리더가 다시 읽으므로 짧게 쓴다.
- 라디오 버튼이나 체크박스 묶음은 Fieldset을 또 겹치지 말고 RadioGroup이나 CheckboxGroup의 레이블을 쓴다.

## 변형

- `plain` → `Plain`. 폼 안에서 제목과 간격으로 구분한다. 바깥 테두리와 안쪽 여백을 생략한다.
- `outlined` → `Default`. 독립된 입력 그룹에 한 겹의 선을 남긴다. 두 변형에서 제목과 비활성 동작은 같다.

## 좁은 화면

범례가 가용 폭 안에서 줄을 바꾸게 한다. 마지막 항목과 그룹 오류의 읽기 순서를 확인한다.

## 상태

- `default` — 제목과 그 아래 Field들 → `Default`
- `disabled` — Fieldset의 `disabled`는 안의 컨트롤을 모두 비활성화하고, 각 컨트롤은 자기 비활성 모양을 보인다 → `Disabled`

## 접근성

- 역할: 네이티브 `<fieldset>`(`group` 역할)이고, FieldsetLegend가 `aria-labelledby`로 이름을 붙인다. FieldsetLegend는 `<legend>`가 아니라 `<div>`를 렌더링한다.
- 키보드: Fieldset이 더하는 키는 없다. `Tab`으로 안의 컨트롤을 차례로 지나고, 비활성 컨트롤은 건너뛴다.
- 포커스: 안의 컨트롤이 각자 포커스 링을 보인다. fieldset 자체는 포커스를 받지 않는다.
- 이름: 묶음에 이름이 생기도록 FieldsetLegend를 꼭 준다.

## 간격

- 입력 필드의 기본 너비가 길어도 필드셋은 컨테이너 너비에 맞게 줄어든다.
- outlined의 테두리 안쪽 패딩 `spacing.md`, 제목과 각 Field 사이 `spacing.md`.
- outlined의 모서리 `radius.lg`, 테두리 `color.line.default`.
- FieldsetLegend는 outlined일 때만 좌우 패딩 `spacing.2xs`, `text.body-md` 굵게.

```pottery-rules
{
  "Fieldset": { "padding": "spacing.md", "gap": "spacing.md", "border-radius": "radius.lg" }
}
```
