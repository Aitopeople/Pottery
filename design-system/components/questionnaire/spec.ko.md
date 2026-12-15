# Questionnaire

에이전트가 몇 가지 선택지와 함께 되묻는 질문. 직접 답을 쓸 수도 있다.

## 사용자가 정하는 내용

질문과 허용 답변, 자유 응답 정책을 정한다. 일반 폼의 단일 선택은 RadioGroup을 쓴다.

## 사용

- 에이전트가 진행하기 전에 사용자의 결정이 필요할 때 쓴다. 선택지는 2~4개, 각각 짧은 동작으로 쓴다("다른 센터로 재배정").
- 답하면 다른 선택지가 잠기고 직접 답하기 칸이 사라진다. 선택은 되돌릴 수 없다. 바꿀 수 있어야 한다면 새 Questionnaire로 다시 묻는다.
- 선택지가 나올 만한 답을 모두 덮지 않는 한 `allowOther`는 켜 둔다(기본값).
- 사용자가 자기 속도로 채우는 폼 필드에는 쓰지 않는다. RadioGroup이나 Select를 쓴다. 파괴적인 동작의 확인에도 쓰지 않는다. AlertDialog를 쓴다.
- 이미 답한 질문(지난 대화)을 보여 줄 때는 `defaultAnswer`를 넘긴다. 이 값에는 `onAnswer`가 불리지 않는다.

## 변형

- `allow-other` — 기본값. 선택지 아래에 직접 답하기 칸(`Write your own answer`)과 보내기 버튼(`Send`)이 있다 → `Default`
- `options-only` — `allowOther={false}`. 선택지만 있다

## 좁은 화면

긴 답을 한 열로 놓고 선택을 구분한다. 키보드를 연 채로 제출하거나 답을 바꿀 수 있어야 한다.

## 상태

- `default` — 답하기 전. 모든 선택지가 켜져 있고 모두 `secondary` → `Default`
- `answered` — 고른 선택지는 `primary`가 되고 `aria-pressed="true"`가 붙는다. 나머지는 비활성화되고 직접 답하기 폼은 사라진다
- `focus-visible` — 키보드로 선택지에 포커스했을 때의 포커스 링 → `FocusVisible`
- 선택지에 hover하면 Button의 hover를 따른다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 질문은 `<p>`. 선택지는 `aria-pressed`를 가진 Button이고, 질문 텍스트를 이름(`aria-label`)으로 하는 `role="group"` 안에 있다. 직접 답하기는 Input과 제출 Button으로 된 `<form>`이다.
- 키보드: `Tab`은 선택지를 차례로 지나 입력란과 보내기 버튼으로 간다. 선택지에서 `Enter`나 `Space`를 누르면 답한다. 입력란에서 `Enter`를 누르면 쓴 답을 보낸다. 비어 있거나 공백뿐이면 무시한다.
- 포커스: `:focus-visible`에서 Button과 Input의 `color.focus` 링. 선택지를 고르면 포커스는 그 선택지에 남고, 나머지는 비활성화되어 탭 순서에서 빠진다. 직접 쓴 답을 보내면 폼이 사라지므로 포커스를 에이전트의 다음 메시지로 옮긴다.
- 이름: 선택지 레이블이 버튼 이름이다. 입력란의 이름은 기본으로 `Write your own answer`(`aria-label`과 placeholder).
- 내장 문구: 영어가 기본이다(`Write your own answer`, `Send`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ other: "직접 답하기", send: "보내기" }}`
- `onAnswer`는 선택지 레이블이나 앞뒤 공백을 뺀 텍스트를 받는다.

## 간격

- 패딩 `spacing.md`, `radius.lg`, `color.surface.default` 배경에 `color.line.default` 테두리.
- 질문, 선택지, 직접 답하기 폼 사이는 `spacing.sm`.
- 선택지 사이, 입력란과 버튼 사이는 `spacing.xs`.
- 선택지는 `sm` Button, 보내기 버튼은 Input 높이에 맞춰 `md` Button.

```pottery-rules
{
  "Questionnaire": { "padding": "spacing.md", "gap": "spacing.sm" }
}
```
