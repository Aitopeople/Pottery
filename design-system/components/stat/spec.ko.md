# Stat

원시 값과 형식으로 쓰는 핵심 숫자. 이전 기간 대비 변화와 어느 방향이 좋은 소식인지를 함께 보인다. StatGroup이 여러 개를 한 줄로 배치한다.

## 사용

- 페이지가 앞세우는 몇 개의 숫자(매출, 주문 수, 환불률)에 쓴다. 대시보드 맨 위나 목록 위의 StatGroup 안에 둔다.
- 원시 숫자와 `format`을 넘긴다. 서식을 입힌 문자열은 넘기지 않는다. Stat이 `@/lib/format`으로 읽는 사람의 언어에 맞게 쓴다. `percent`는 퍼센트포인트 값을 받는다(2.4는 2.4%).
- `previous`는 같은 지표를 같은 단위로 잰 이전 기간 값일 때만 넘긴다. 어느 기간인지는 StatGroup의 `label`이나 `hint`에 적는다.
- 좋은 방향이 증가가 아닌 Stat에는 꼭 `goodWhen`을 정한다. 환불, 배송 지연, 오류는 `"down"`, 어느 방향도 그 자체로 소식이 아니면 `"neutral"`.
- 목표 대비 진행(Meter나 Progress), 시간에 따른 추이(Chart), 표 칸의 값에는 쓰지 않는다.
- StatGroup 하나에 여섯 개까지. 그보다 많은 숫자는 표에 둔다.

## 변형

- `number` — `format="number"`, 기본값. 자릿수를 묶어 쓴다. "1,204" → `Formats`
- `compact` — `format="compact"`: 줄여 쓴다. 한국어 "128.34만", 영어 "1.3M" → `Formats`
- `currency` — `format="currency"`: 한국어 "48,200,000원", 영어 "₩48,200,000". `currency="USD"`로 통화를 바꾼다 → `Formats`
- `percent` — `format="percent"`: 소수 첫째 자리까지의 퍼센트포인트, "2.4%". 변화는 포인트로 쓴다("−0.5%p", "−0.5 pp") → `Formats`

## 상태

- `default` — 이름, 값, 부호와 글로 쓴 변화, 선택 사항인 도움말 → `Default`
- `missing` — `value={null}`: 화면에는 대시, 스크린 리더에는 "No data". 변화는 보이지 않는다 → `Missing`
- `no-previous` — `previous`가 없다. 변화 줄 없이 숫자만 → `NoPrevious`
- `good-when-down` — `goodWhen="down"`: 감소는 `color.success.fg`, 증가는 `color.danger.fg` → `GoodWhenDown`
- `good-when-neutral` — `goodWhen="neutral"`: 부호가 붙은 변화를 방향과 관계없이 `color.fg.subtle`로 → `GoodWhenNeutral`
- `no-change` — 값이 같거나, 차이가 형식에서 0으로 반올림된다. "+0"이 아니라 "No change"를 `color.fg.subtle`로 → `NoChange`
- `large-number` — 전체 자릿수로 쓴 긴 숫자는 넘치지 않고 자기 열 안에서 줄바꿈되고, 변화의 부호는 금액에서 떨어지지 않는다. `compact`는 한 줄에 둔다 → `LargeNumber`
- Stat에는 상호작용 상태가 없다.

## 접근성

- 역할: Stat은 `<div>` 안의 일반 텍스트이고, 이름, 값, 변화, 도움말 순서로 읽힌다. StatGroup은 `label`(`aria-label`)로 이름 붙은 `<section>`이라 region 랜드마크다. "이번 달"처럼 기간으로 이름을 붙인다.
- 변화를 색만으로 전하지 않는다. 화면과 스크린 리더 모두 같은 글과 부호 붙은 금액으로 쓴다. "vs previous +₩3,600,000", 한국어 문구라면 "이전 대비 +3,600,000원". 감소에는 빼기 기호(−, U+2212)를 쓰고, 대부분의 스크린 리더는 "마이너스"로 읽는다. 단어 결합 문자(word joiner)로 부호를 금액과 같은 줄에 둔다.
- 색조는 그 변화가 좋은 소식인지를 더한다. 무엇이 어느 방향으로 움직였는지는 부호와 이름이 이미 말한다. 좋은 방향이 분명한 이름을 고른다("환불률", "배송 지연").
- 값이 없으면 스크린 리더에서 숨긴 대시(`aria-hidden`)를 보이고 "No data"로 읽는다.
- 키보드: 없다. Stat은 포커스를 받지 않는다. 포커스: 자기 포커스 스타일이 없다.
- 내장 문구: 기본은 영어다(`No change`, `vs previous`, `No data`). 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" }}`.
- 숫자는 고정폭 숫자(tabular figures)로 써서, 값이 바뀌어도 자리가 맞는다.

## 간격

- Stat: 이름, 값, 변화, 도움말 사이 `component.stat.gap` (`spacing.3xs`). 값은 `text.heading-md` semibold, `color.fg.default`. 이름, 변화, 도움말은 `text.label-sm`, `color.fg.subtle`이고, 부호 붙은 금액만 색조를 따른다.
- StatGroup: Stat 사이 `spacing.lg`. 최소 11rem 너비의 열이 줄을 나눠 쓴다. 휴대폰에서는 한두 개, 넓은 페이지에서는 여섯 개까지. 페이지가 Stat의 크기를 정하지 않는다.

```pottery-rules
{
  "Stat": { "gap": "component.stat.gap" },
  "StatGroup": { "gap": "spacing.lg" }
}
```
