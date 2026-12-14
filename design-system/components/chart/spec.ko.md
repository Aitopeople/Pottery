# Chart

recharts 차트에 팀 토큰(색, 글자)을 입히는 틀이다.

## 사용

- 요일별 주문 수처럼 몇 개 계열의 추세나 비교를 보여줄 때 쓴다.
- 정확한 값이 필요하면 Table을 쓰거나, 같은 데이터의 Table을 차트 옆에 둔다. 숫자 하나는 그 수치를 담은 Card로, 범위 안의 값 하나는 Meter나 Progress로 보여준다.
- 계열 색은 graphic 토큰을 쓴다. `chartColors`(`color.graphic.1`~`color.graphic.3`)에서 가져온다. graphic은 extendable이라 제품에서 차트를 고치지 않고 바꿀 수 있다.
- recharts 차트 하나만 자식으로 넣는다. ChartContainer가 너비를 채우고 높이는 `height`(기본 240px)로 맞춘다.

## 변형

없음. ChartContainer 안에서 recharts 차트 종류(BarChart, LineChart 등)를 고른다.

## 상태

- `default` — 데이터, 축, 격자를 토큰 색으로 그린 차트 → `Bars`
- `SalesAndRefunds`는 월별 금액과 계열 이름을 실선·점선, 범례, 툴팁과 표에서 공유한다. 환불액 0원은 그대로 표시하고 집계가 빠진 달은 선을 끊고 ‘자료 없음’으로 읽는다. 방향키로 월별 금액을 확인한다.

## 접근성

- 역할: `<figure>`. 차트에 무엇을 보여주는지 `aria-label`("요일별 주문 수")로 적는다.
- 그려진 값은 텍스트로 노출되지 않는다. 핵심 수치를 주변 글이나 Table에 넣어 스크린 리더 사용자도 같은 정보를 얻게 한다.
- 키보드: recharts의 접근성 레이어가 기본으로 켜져 있다. 차트 영역(`<svg role="application">`)이 탭 정지점이 되고, `←`와 `→`로 툴팁을 데이터 지점 사이에서 옮기며 `Enter`로 툴팁을 보이고 숨긴다.
- 포커스: `:focus-visible`에서만 차트 영역에 `color.focus` 링, 두께 2px, 오프셋 2px.
- 색: 계열을 색으로만 구분하지 않는다. 계열이 둘 이상이면 Legend나 직접 레이블을 붙인다.

## 간격

적용되는 간격 토큰이 없다. 차트는 담긴 칸을 채운다. 축 글자는 `text.label-sm`, `color.fg.subtle`이고 격자선은 `color.line.default`를 쓴다.

```pottery-rules
{}
```
