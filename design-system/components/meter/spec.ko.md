# Meter

정해진 범위 안에서 값의 크기를 보여 준다: 한도 대비 사용량, 점수. 진행 중인 작업에는 Progress를 쓴다.

## 사용

- 무언가 바꾸기 전까지 그대로인 측정값에 쓴다: 이번 달 발송 한도 사용량, 저장 공간 사용량, 완성도 점수.
- 범위가 0–100이 아니면 `min`과 `max`를 준다. 값은 그 범위에 대한 백분율로 표시된다.
- `label`은 항상 넘긴다. 미터의 보이는 이름이자 접근 가능한 이름이 된다.
- 완료를 향해 가는 작업에는 Progress를 쓴다. 최댓값이 없는 단순한 개수에는 미터를 쓰지 않고 숫자를 텍스트로 보여 준다.

## 변형

없음. `label`을 주면 막대 위에 레이블과 백분율이 나온다.

## 상태

- `default` — 막대가 범위에서 값이 차지하는 비율만큼 차고 백분율이 보인다 → `Default`
- 미터의 모양은 하나다. 최댓값에 가까워져도 경고 색으로 바뀌지 않는다. 기준선을 넘는 것이 중요하면 옆에 텍스트로 적는다.

## 접근성

- 역할: Base UI Meter가 `role="meter"`와 `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`(서식을 적용한 백분율)를 그린다.
- 키보드: 없음. Meter는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: `label`은 Base UI `Meter.Label`을 그리고, `aria-labelledby`로 미터의 이름이 된다. `label`이 없으면 미터에 접근 가능한 이름이 없고 컴포넌트가 `aria-label`도 받지 않으므로, 빼지 않는다.
- `aria-valuetext`는 백분율이다. 실제 양("7,200 / 10,000건")이 중요하면 레이블이나 미터 옆에 적는다.

## 간격

- 레이블 줄과 트랙 사이는 `spacing.2xs`.
- 트랙은 높이 0.5rem, `color.surface.muted`, 모서리 `radius.max`. 채움은 `color.primary`.
- 레이블 줄은 `text.body-sm`. 레이블은 `color.fg`, 백분율은 `color.fg.subtle`.

```pottery-rules
{
  "Meter": { "gap": "spacing.2xs" }
}
```
