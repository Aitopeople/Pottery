# Grid

두 모드 모두 가까운 Grid에서 containerSpan을 계산한다. 자기 정렬과 숨김은 외부 프레임에 적용하며 사용자 정의 선택자는 containerClassName에 지정한다.

gap과 별도로 rowGap과 columnGap을 정할 수 있다. align은 교차축을, justifyItems는 셀 내부 가로 정렬을 정한다. 반응형 값은 { base, md, lg }를 쓴다.

span은 가까운 Grid의 기준을 따라 실제 열 수를 지정한다. container 모드의 md와 lg는 각각 42rem과 56rem이다.

숫자형 containerSpan은 12분율을 현재 열 수에 곱해 올림한다. 예를 들어 6은 1·2·3열에서 각각 1·1·2칸을 쓴다. 객체형 containerSpan은 실제 칸 수를 직접 지정한다.

페이지 레이아웃 단위의 컬럼 그리드. 기본 4열, `md`부터 8열, `lg`부터 12열.

숫자형 grid-cols 유틸리티는 화면과 컨테이너 구간별로 실제 적용된 열 수를 사용한다. 열 수를 알 수 없는 템플릿은 비율을 자동 배치하고 12는 전체 너비로 유지한다. 컨테이너 모드에서 너비와 flex 크기는 쿼리 기준 요소에 적용된다. 바깥 배치는 containerClassName이나 containerStyle로 지정한다.

## 사용자가 정하는 내용

구간별 열 수와 항목이 차지할 칸을 함께 정한다. 가용 폭에 맞춰 같은 너비로 나열하면 SimpleGrid를 쓴다.

## 사용

- 구역마다 정해진 열 수를 차지하는(`GridItem span`) 페이지 레이아웃 단위의 컬럼 배치에 쓴다.
- 같은 너비의 카드를 나열하고 열 수를 남는 너비에 맡기려면 SimpleGrid를 쓴다.
- 요소를 한 행이나 한 열로만 놓으면 Stack이나 Flex를 쓴다.
- 행끼리 비교하는 표 형식 데이터에는 쓰지 않는다. Table이나 DataTable을 쓴다.

## 변형

없음. `columns`로 열 수(1–12)를 숫자 하나나 `{ base, md, lg }`로 정한다. 기본값은 `{ base: 4, md: 8, lg: 12 }`. `GridItem`의 `span`은 항목이 차지할 칸 수를 숫자(1–12)나 `{ base, md, lg }`로 지정한다.

## 좁은 화면

열 수에 맞춰 `span={{ base: 1, md: 2 }}`처럼 구간별로 지정한다. 생략한 구간은 이전 값을 이어받는다. 유효 열 수보다 큰 span은 암시적 열을 만든다.

## 상태

- `default` — 4열에서 `lg`부터 12열이 되는 그리드 → `Default`
- Grid에는 상호작용 상태가 없다.

## 접근성

- 역할: Grid와 GridItem 모두 역할이 없는 `<div>`. CSS grid는 표 의미를 더하지 않는다.
- 키보드: 포커스를 받지 않는다. 탭 순서와 읽기 순서는 열 배치가 아니라 DOM 순서를 따른다.
- 포커스: 자체 포커스 표시가 없다.
- 모든 브레이크포인트에서 DOM 순서와 보이는 순서를 같게 둔다.

## 간격

- `gap`은 `spacing.*` 토큰 이름이나 `{ base, md, lg }`를 받는다. 기본은 `spacing.md`이고, 열 간격과 행 간격에 함께 적용된다.
- GridItem에는 자체 간격이 없다.

```pottery-rules
{
  "Grid": { "gap": "spacing.md" }
}
```

간격은 반응형 프리셋과 CSS 길이 또는 변수를 지원한다. Grid의 열은 columns="2fr 3fr"처럼 지정할 수 있다.
