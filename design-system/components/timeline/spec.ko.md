# Timeline

한 레코드에 일어난 일을 최신순으로 보여 준다. 누가, 언제, 무엇을 했는지. 표시점과 선이 사건을 잇는다.

## 사용자가 정하는 내용

사건 순서와 시각, 행위자 이름과 상세 접근을 정한다. 진행 중인 작업의 단계에는 Stepper를 쓴다.

## 사용

- 상세 페이지에서 레코드의 기록을 보여 줄 때 쓴다. 계정의 변경, 주문의 단계, 요청에 단 답변 같은 것이다.
- `time`에 유효한 `Date`나 밀리초 단위의 타임스탬프를 넘긴다. 타임라인이 PotteryProvider의 언어와 시간대로 쓰고(항목의 `timeZone`이 우선한다), 최신 항목이 먼저 오도록 정렬한다. 시각이 같은 항목은 넘긴 순서를 지킨다. 시각이 유효하지 않으면 해당 항목을 시각 표시 없이 맨 뒤에 둔다.
- 사건은 일어난 일을 문장으로("등급을 일반에서 VIP로 바꿨어요"), `actor`는 그 일을 한 주체(사람, 팀, "시스템")로 쓴다.
- 목록에는 누구의 기록인지 말하는 `label`("계정 기록")을 준다.
- 기록이 아직 없을 때 페이지가 말하려는 바를 `empty`(또는 `labels.empty`)로 넘긴다.
- 앞으로 남은 단계(Stepper), 실시간 진행(Trace), 걸러 보고 검색하는 긴 로그(표)에는 쓰지 않는다.
- `formatDateTime`은 연도를 쓰지 않는다. 1년보다 오래된 기록이면 사건에 연도를 쓰거나 목록을 올해로 한정한다.

## 변형

- `no-actor` — `actor`가 없는 항목. 자동으로 일어난 사건에 시각만 쓴다 → `NoActor`

## 좁은 화면

표시를 각 사건의 첫 줄에 맞춘다. 시각과 행위자 이름이 연결선을 침범하지 않게 줄바꿈한다.

## 상태

- `default` — 최신순 사건, 사건마다 누가, 언제, 무엇을 → `Default`
- `sorted-by-time` — 오래된 순으로 넘긴 항목도 최신순으로 보인다 → `SortedByTime`
- `long-content` — 긴 사건과 띄어쓰기 없는 긴 한국어 이름이 표시점 옆에서 줄바꿈된다 → `LongContent`
- `empty` — 항목이 없다. 빈 목록 대신 그렇다고 말하는 한 줄을 `color.fg.subtle`로 → `Empty`
- Timeline에는 상호작용 상태가 없다.

## 접근성

- 역할: `label`(`aria-label`)로 이름 붙인 `<ol>`이고, 사건마다 `<li>`다. 순서가 곧 차례(최신순)이므로 표시점과 선은 장식(`aria-hidden`)이다.
- 시각은 ISO `datetime` 속성이 있는 `<time>`이고, 화면에 쓴 대로 읽힌다.
- 키보드: 자체 동작은 없다. 사건 안의 링크나 버튼은 자기 동작을 그대로 가진다.
- 내장 문구: 한국어는 "아직 기록이 없어요", 영어는 "No activity yet"이다. `labels={{ empty }}`로 바꾼다.

## 간격

- 표시점 열과 내용 사이 `spacing.sm`, 사건 사이 `component.timeline.event-gap` (`spacing.lg`), 누가-언제 줄과 사건 사이 `spacing.3xs`.
- 표시점은 `color.primary.default`의 `spacing.xs` 크기 점이고 위에서 `spacing.2xs` 떨어진다. 선은 `color.line.default`.
- 누가는 `text.label-sm` medium `color.fg.default`, 시각은 `text.label-sm` `color.fg.subtle`, 사건은 `text.body-sm` `color.fg.default`.

```pottery-rules
{
  "TimelineItem": { "column-gap": "spacing.sm", "padding-bottom": "component.timeline.event-gap" }
}
```
