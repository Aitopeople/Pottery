# Skeleton

불러올 내용의 모양을 미리 보여 준다. 모션 줄이기를 켜면 깜빡이지 않는다.

## 사용

- 레이아웃을 아는 내용을 불러오는 동안 쓴다: 목록 행, 카드, 표 셀. 실제 내용과 크기와 모양을 맞춰서 내용이 들어올 때 화면이 튀지 않게 한다.
- 블록마다 크기는 `className`으로 정하고(`h-…`, `w-…`), 아바타는 `rounded-…` 클래스 대신 `shape="circle"`을 준다.
- 모양을 모르거나 동작 뒤에 잠깐 기다릴 때(저장 중)는 Spinner를 쓴다. 작업이 얼마나 진행됐는지 알면 Progress를 쓴다.
- 불러오기에 실패하면 스켈레톤을 남겨 두지 않는다. Alert나 Empty로 바꾼다.

## 변형

없음. 크기가 다른 블록을 조합해 내용의 모양을 만든다.

## 상태

- `default` — 자리 표시 블록 한 줄. `animate.pulse`로 깜빡인다 → `Row`
- 모션 줄이기(`prefers-reduced-motion: reduce`)를 켜면 깜빡임이 멈추고 블록이 가만히 있다. 시스템 설정을 따르므로 스토리가 없다.

## 접근성

- 역할: `aria-hidden`이 붙은 `<div>`라 스크린 리더가 건너뛴다.
- 키보드: 없음. Skeleton은 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: 없음. 영역을 불러오는 중이라는 사실은 따로 알린다. 채워질 컨테이너에 `aria-busy="true"`를 주고 내용이 들어오면 지우거나, 영역 전체에 Spinner(`role="status"`)를 하나 둔다.

## 간격

- 모서리는 기본 `radius.md`, 색은 `color.surface.muted`.
- 너비와 높이는 쓰는 쪽에서 정한다. 블록 사이 간격은 실제 내용과 같게 둔다(예시에서는 글줄 사이 `spacing.xs`, 아바타와 글 사이 `spacing.sm`).

```pottery-rules
{
  "Skeleton": { "border-radius": "radius.md" }
}
```
