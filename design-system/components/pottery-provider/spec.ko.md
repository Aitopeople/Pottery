# Pottery Provider

안에 든 컴포넌트의 언어와 시간대를 정한다. 서버와 브라우저가 같은 글을 쓰게 한다.

## 사용자가 정하는 내용

읽는 사람의 언어와 시각을 보여 줄 시간대를 정한다. 제품의 시간대를 쓰거나 계정에 저장된 시간대를 쓴다.

## 사용

- 앱의 가장 바깥에 한 번 둔다. `<PotteryProvider locale="ko" timeZone="Asia/Seoul">`. 서버는 페이지의 `lang`도 읽는 사람의 시계도 모른다. 서버에서 렌더링하는 앱에는 이 설정이 있어야 금액, 날짜, 내장 문구가 처음부터 일치한다.
- 없으면 페이지의 `lang`과 브라우저의 시간대를 따른다. 서버는 영어와 UTC로 쓰고, 브라우저는 하이드레이션이 끝난 뒤 바꾼다.
- 직접 만든 컴포넌트에서는 `useFormat()`을 쓴다. `f.money(48200000)`, `f.dateTime(order.paidAt)`, `f.text({ en: "Save", ko: "저장" })`. `date`, `dateTime`, `relative`, `range`는 시각을 시간대에 맞춰 쓴다. `day`와 `days`는 DatePicker의 값 같은 달력 날짜를 옮기지 않고 그대로 쓴다.
- React 밖에서는 `@/lib/format`의 `createFormat({ locale, timeZone })`로 같은 객체를 만든다.
- 겹쳐 쓰면 넘긴 값만 바뀐다. 지점 페이지만 그 지점의 시간대로 보일 때 쓴다.
- 페이지의 `lang`을 정하거나 제품 문구를 번역하지 않는다. `lang`도 함께 지정하고, 제품 문구는 번역 라이브러리에 둔다. 글쓰기 방향은 Direction이 정한다.
- Pottery 미리보기에서는 대시보드 언어가 `locale`보다 우선한다.

## 변형

- `seoul` — `timeZone="Asia/Seoul"`: UTC 16시 30분의 결제가 다음 날로 보인다 → `Seoul`
- `new-york` — 같은 결제를 뉴욕 시간으로 → `NewYork`

## 좁은 화면

요소도 레이아웃도 더하지 않는다.

## 상태

- `default` — 넘긴 언어와 시간대 → `Seoul`
- PotteryProvider에는 상호작용 상태가 없다.

## 접근성

- 역할: 없음. 요소를 렌더링하지 않는다.
- 화면 낭독기는 `lang`으로 목소리를 고르므로 페이지의 `lang`이 `locale`과 같아야 한다.
- 키보드와 포커스: 없음.

## 간격

- PotteryProvider는 간격을 더하지 않는다.

```pottery-rules
{}
```
