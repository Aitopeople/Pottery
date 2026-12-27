# Meter

정해진 범위 안에서 값의 크기를 보여 준다: 한도 대비 사용량, 점수. 진행 중인 작업에는 Progress를 쓴다.

`unstyled`로 기본 스타일을 빼면 초점과 상태 표시도 직접 정한다. `classNames`로 각 부위의 스타일을 지정할 수 있다.

## 사용자가 정하는 내용

현재 값과 의미 있는 범위, 단위를 정한다. 작업의 완료 정도는 Progress를 쓴다.

## 사용

- 무언가 바꾸기 전까지 그대로인 측정값에 쓴다: 이번 달 발송 한도 사용량, 저장 공간 사용량, 완성도 점수.
- 범위가 0–100이 아니면 `min`과 `max`를 준다. 값은 그 범위에 대한 백분율로 표시된다.
- 비율보다 실제 양이 중요하면 `valueLabel`을 준다: `(value, max) => "8,200 / 10,000"`. 이 글자가 백분율 자리에 놓인다.
- 한도 대비 사용량에는 `warnAt`을 준다. 범위에 대한 비율이고 0에서 1 사이다(`0.8`은 80%). 그러면 값이 한도에 가까운지, 한도를 넘었는지를 미터가 알린다. Meter는 얼마나 가까운지만 말한다. 한도에서 무슨 일이 생기는지(건당 과금, 차단)는 화면이 옆에 문장으로 적는다.
- `label`은 항상 넘긴다. 미터의 보이는 이름이자 접근 가능한 이름이 된다.
- 완료를 향해 가는 작업에는 Progress를 쓴다. 최댓값이 없는 단순한 개수에는 미터를 쓰지 않고 숫자를 텍스트로 보여 준다.

## 변형

없음. `label`을 주면 막대 위에 레이블과 백분율이 나온다. 상태(아래 상태 절)가 있으면 `label`이 없어도 값과 상태 글자가 나온다.

## 좁은 화면

이름은 줄을 바꾸고 값과 단위는 읽을 수 있게 함께 둔다. 고대비에서도 동등한 글 값을 제공한다.

## 상태

- `default` — 막대가 범위에서 값이 차지하는 비율만큼 차고 백분율이 보인다 → `Default`
- `value-label` — 백분율 자리에 `valueLabel`의 글자 → `ValueLabel`
- `near` — `warnAt`이 있고, 범위에서 값이 차지하는 비율 `(value - min) / (max - min)`이 `warnAt` 이상이다. 값 뒤에 `labels.near`("Close to the limit")를 `color.warning.fg`로 쓰고, 채움은 `color.warning.default`, 루트에 `data-status="near"`가 붙는다 → `NearLimit`
- `over` — `warnAt`이 있고, `value`가 `max`보다 크다. 값 뒤에 `labels.over`("Over the limit")를 `color.danger.fg`로 쓰고, 채움은 `color.danger.default`, 루트에 `data-status="over"`가 붙는다. 막대는 가득 찬 채로 둔다 → `OverLimit`
- 미터는 `warnAt`이 없을 때 모양이 하나고 상태도 없다. 최댓값에 가까워져도 경고 색으로 바뀌지 않고, 루트에 `data-status`가 없다. 이때 기준선을 넘는 것이 중요하면 옆에 텍스트로 적는다.

## 접근성

- 역할: Base UI Meter가 `role="meter"`와 `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`(서식을 적용한 백분율)를 그린다.
- 키보드: 없음. Meter는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: `label`은 Base UI `Meter.Label`을 그리고, `aria-labelledby`로 미터의 이름이 된다. 보이는 `label`이 없으면 `aria-label`을 준다 → `BarOnly`. 둘 중 하나는 있어야 한다.
- `aria-valuetext`는 백분율이고, `valueLabel`이 있으면 그 글자다("8,200 / 10,000"). `max`를 넘으면 `aria-valuenow`는 `max`에 머물고, `valueLabel`이 없으면 백분율은 100%로 읽힌다. 넘은 양이 중요한 곳에는 `valueLabel`을 준다.
- 상태를 색으로만 알리지 않는다. 상태 글자는 항상 값 뒤에 보이고 `aria-valuetext`에도 붙는다("8,200 / 10,000, Close to the limit"). 보조 기술은 미터 안의 글자가 아니라 미터의 값을 읽기 때문이다. 두 채움 색 모두 트랙과 3:1을 지킨다.
- 상태 글자는 `labels`에서 온다. 예: `labels={{ near: "한도에 가까워요", over: "한도를 넘었어요" }}`
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("한도에 가까워요", "한도를 넘었어요"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 레이블 줄과 트랙 사이는 `spacing.2xs`.
- 트랙은 높이 0.5rem, `color.surface.muted`, 모서리 `radius.max`. 채움은 `color.primary`이고, `near`일 때 `color.warning.default`, `over`일 때 `color.danger.default`다.
- 레이블 줄은 `text.body-sm`. 레이블은 `color.fg`, 백분율은 `color.fg.subtle`.
- 상태가 있으면 값과 상태 글자 사이는 `spacing.xs`, 레이블과 값 사이는 최소 `spacing.sm`. 한 줄에 다 들어가지 않으면 값과 상태 글자가 레이블 아래, 줄의 끝으로 내려간다.

```pottery-rules
{
  "Meter": { "gap": "spacing.2xs" }
}
```
