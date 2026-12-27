# Progress

끝이 있는 작업이 얼마나 진행됐는지 보여 준다. 값이 고정된 측정값(용량, 점수)은 Meter를 쓴다.

`unstyled`로 기본 스타일을 빼면 초점과 상태 표시도 직접 정한다. `classNames`로 각 부위의 스타일을 지정할 수 있다.

## 사용자가 정하는 내용

작업 이름과 완료 정도가 알려져 있는지 정한다. 작업 완료와 무관한 범위 값은 Meter를 쓴다.

## 사용

- 한동안 이어지며 진행 정도를 알려 주는 작업에 쓴다: 파일 업로드, 송장 일괄 출력, 행 가져오기.
- `label`은 항상 넘긴다. 막대의 보이는 이름이자 접근 가능한 이름이 되고, 옆에 백분율이 나온다.
- 양을 아직 모르면 `value={null}`을 넘기고, 알게 되는 즉시 숫자로 바꾼다.
- 작업이 아닌 범위 안의 값(저장 공간 사용량, 점수)에는 Meter를 쓴다. 진행 정도를 잴 수 없는 짧은 대기에는 Spinner를 쓴다.

## 변형

없음. `label`을 주면 막대 위에 레이블과 백분율이 나온다.

## 좁은 화면

막대가 짧아져도 작업 이름과 완료 정보를 확인할 수 있게 한다. 미정, 0, 완료를 구분한다.

## 상태

- `default` — 확정 상태. 막대가 `value` 퍼센트만큼 차고 백분율이 보인다 → `Default`
- `indeterminate` — `value={null}`. 트랙의 1/3 길이 막대가 트랙을 가로질러 움직인다(`animate.progress`). 동작 줄이기에서는 대신 트랙 전체가 불투명도 50%로 찬다. 백분율은 없어서 0%와 헷갈리지 않는다 → `Indeterminate`
- `complete` — `value`가 최댓값(100). Base UI가 `data-complete`를 붙인다 → `Complete`

## 접근성

- 역할: Base UI Progress가 `role="progressbar"`와 `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`(서식을 적용한 백분율)를 그린다. 미확정 상태에서는 `aria-valuenow`가 빠지고 "indeterminate progress"로 읽힌다.
- 키보드: 없음. Progress는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: `label`은 Base UI `Progress.Label`을 그리고, `aria-labelledby`로 막대의 이름이 된다. 보이는 `label`이 없으면 `aria-label`을 준다 → `BarOnly`. 둘 중 하나는 있어야 한다.
- 진행 변화는 그때그때 알리지 않는다. 작업이 끝나면 `role="status"` 영역이나 Toast로 알린다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(미확정 막대는 `aria-valuetext`로 "진행 중"이라고 읽힌다). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 레이블 줄과 트랙 사이는 `spacing.2xs`.
- 트랙은 높이 0.5rem, `color.surface.muted`, 모서리 `radius.max`. 채움은 `color.primary`.
- 레이블 줄은 `text.body-sm`. 레이블은 `color.fg`, 백분율은 `color.fg.subtle`.

```pottery-rules
{
  "Progress": { "gap": "spacing.2xs" }
}
```
