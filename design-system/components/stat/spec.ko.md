# Stat

공유 행의 간격은 gap-x와 gap-y로 나누어 정한다. 자식 종류가 섞이거나 두 값을 함께 쓴 gap 클래스는 독립 배치를 유지한다.

textAlign 또는 classNames의 label, value, change, hint를 조절할 수 있다. StatGroup은 각 항목의 자연 높이를 유지한다. 비교할 때 align="compare"를 쓰고 gridClassName으로 배치한다. 비교 모드에서 gridClassName은 지표 행 사이 간격을, 각 Stat은 내부 간격을 정한다.

Stat은 수치에 이름을 붙이고 필요에 따라 비교값과 도움말을 보여 준다. StatGroup은 관련 지표를 넘긴 순서대로 배치한다.

## 사용

- 이름이 필요한 숫자를 단독으로 표시하거나 이름 있는 그룹으로 묶는다. 목표 대비 진행은 Meter나 Progress, 연속된 값의 추이는 차트로 나타낸다.
- 숫자나 `null`을 넘긴다. 기본 형식은 PotteryProvider의 언어나 `locale`을 따른다. `percent`는 퍼센트포인트 값을 받는다(2.4는 2.4%).

## 사용자가 정하는 내용

- 지표와 이름, 위치, 정밀도를 고른다. 직접 만든 `format(value, locale)`은 단위를 포함한 문구를 돌려준다. 반올림을 확인하기 위해 변화량의 절댓값과 0도 전달한다. 변화량의 부호는 Stat이 붙인다.
- 같은 단위끼리 비교한다. 기준값이 있을 때만 `previous`를 넘기고 `labels.vsPrevious`나 `hint`에 기준을 적는다. 변화의 의미에 따라 `goodWhen`을 고른다. 기본은 `"neutral"`이다. 어느 쪽이 더 좋다고 할 수 없으면 `"neutral"`을 쓴다.
- 지표 수와 순서를 정한다. 많은 값을 행과 열로 비교해야 하면 표를 고려한다.

## 변형

- `number` — `format="number"`, 기본값. 자릿수를 묶어 쓴다. "1,204" → `Formats`
- `compact` — `format="compact"`: 줄여 쓴다. 한국어 "128.34만", 영어 "1.3M" → `Formats`
- `currency` — `format="currency"`: 한국어 "48,200,000원", 영어 "₩48,200,000". `currency="USD"`로 통화를 바꾼다 → `Formats`
- `percent` — `format="percent"`: 소수 첫째 자리까지의 퍼센트포인트, "2.4%". 변화는 포인트로 쓴다("−0.5%p", "−0.5 pp") → `Formats`
- `custom-unit` — 밀리초로 잰 응답 시간처럼 지표에 맞는 표시 함수를 넘긴다 → `CustomUnit`

## 좁은 화면

비교 모드에서 StatGroup은 같은 줄의 이름, 값, 변화량과 도움말 위치를 맞춘다. 길이가 다른 이름, 음수와 비교값 생략을 시험한다. 한 열에서는 실제 있는 부분만 차지한다.

## 상태

- `default` — 이름, 값, 부호와 글로 쓴 변화, 선택 사항인 도움말 → `Default`
- `missing` — `value={null}`이거나 유한한 수가 아닌 경우다. 화면에는 대시, 스크린 리더에는 "No data". 변화는 보이지 않는다 → `Missing`
- `no-previous` — `previous`가 없다. 변화 줄 없이 숫자만 → `NoPrevious`
- `good-when-down` — `goodWhen="down"`: 감소는 `color.success.fg`, 증가는 `color.danger.fg` → `GoodWhenDown`
- `good-when-neutral` — `goodWhen="neutral"`: 부호가 붙은 변화를 방향과 관계없이 `color.fg.subtle`로 → `GoodWhenNeutral`
- `no-change` — 값이 같거나, 차이가 형식에서 0으로 반올림된다. "+0"이 아니라 "No change"를 `color.fg.subtle`로 → `NoChange`
- `large-number` — 전체 자릿수로 쓴 긴 숫자는 넘치지 않고 자기 열 안에서 줄바꿈되고, 변화의 부호는 금액에서 떨어지지 않는다. `compact`는 한 줄에 둔다 → `LargeNumber`
- Stat에는 상호작용 상태가 없다.

## 접근성

- 역할: Stat은 `<div>` 안의 일반 텍스트이고, 이름, 값, 변화, 도움말 순서로 읽힌다. StatGroup은 `label`(`aria-label`)로 이름 붙은 `<section>`이라 region 랜드마크다. 묶음의 공통 맥락을 이름으로 쓴다.
- 변화를 색만으로 전하지 않는다. 화면과 스크린 리더 모두 같은 글과 부호 붙은 금액으로 쓴다. "vs previous +₩3,600,000", 한국어 문구라면 "이전 대비 +3,600,000원". 감소에는 빼기 기호(−, U+2212)를 쓰고, 대부분의 스크린 리더는 "마이너스"로 읽는다. 단어 결합 문자(word joiner)로 부호를 금액과 같은 줄에 둔다.
- 색조는 그 변화가 좋은 소식인지를 더한다. 무엇이 어느 방향으로 움직였는지는 부호와 이름이 이미 말한다. 좋은 방향이 분명한 이름을 고른다("환불률", "배송 지연").
- 값이 없으면 스크린 리더에서 숨긴 대시(`aria-hidden`)를 보이고 "No data"로 읽는다.
- 키보드: 없다. Stat은 포커스를 받지 않는다. 포커스: 자기 포커스 스타일이 없다.
- 내장 문구: 한국어는 "변화 없음", "이전 대비", "값 없음", 영어는 "No change", "vs previous", "No data"다. 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ vsPrevious: "지난주 대비" }}`.
- 숫자는 고정폭 숫자(tabular figures)로 써서, 값이 바뀌어도 자리가 맞는다.

## 간격

- Stat: 이름, 값, 변화, 도움말 사이 `component.stat.gap` (`spacing.3xs`). 값은 `text.numeric` semibold, `color.fg.default`. 이름, 변화, 도움말은 `text.label-sm`, `color.fg.subtle`이고, 부호 붙은 금액만 색조를 따른다.
- StatGroup은 지표 사이에 `spacing.lg`를 둔다. 열은 한 줄을 나눠 쓰고 최소 너비는 11rem과 가용 폭 중 작은 값이다.

```pottery-rules
{
  "Stat": { "gap": "component.stat.gap" },
  "StatGroup": { "gap": "spacing.lg" }
}
```
