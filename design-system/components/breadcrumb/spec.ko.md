# Breadcrumb

제품의 맨 위에서 현재 화면까지의 경로를 보여준다.

## 사용자가 정하는 내용

계층과 현재 위치, 이동할 곳을 정한다. 같은 수준의 보기 전환에는 Tabs를 쓴다.

## 사용

- 3단계 이상 깊은 화면에서 쓴다. 한 단계 이상 위로 바로 돌아갈 수 있게 한다.
- 마지막 항목은 현재 화면이라 링크가 아니라 BreadcrumbPage다.
- 주 내비게이션(Sidebar)이나 작업 진행 표시(Stepper) 대신 쓰지 않는다.
- 모든 단계는 실제로 열 수 있는 화면이어야 한다. 자기 화면이 없는 단계는 뺀다.

## 변형

없음. BreadcrumbItem을 자식으로 넣으면 Breadcrumb이 사이에 구분자를 그린다.

## 좁은 화면

중간 단계를 접어도 현재 위치를 표시하고 상위 위치로 이동할 수 있게 한다.

## 상태

- `default` — 상위 화면은 링크, 현재 화면은 마지막에 둔다 → `Default`
- `current` — BreadcrumbPage는 `aria-current="page"`가 붙고 `color.fg.default`, 중간 굵기로 그린다 → `Default`
- `focus-visible` — 키보드로 링크에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover는 링크를 `color.fg.subtle`에서 `color.fg.default`로 바꾸고 밑줄을 긋는다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: `<ol>`을 감싼 `<nav>` 랜드마크. `/` 구분자는 `aria-hidden` 목록 항목이라 스크린 리더는 화면만 센다.
- 이름: `<nav>`의 기본 이름은 "현재 위치", 영어로는 "Breadcrumb"이다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(랜드마크 이름, "현재 위치"). `aria-label`로 바꾼다.
- 키보드: `Tab`으로 링크 사이를 이동하고 `Enter`로 연다. BreadcrumbPage는 일반 텍스트라 포커스를 받지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px, 모서리 `radius.sm`.
- Breadcrumb은 모든 자식 사이에 구분자를 넣으므로 BreadcrumbItem만 넣는다(`null`을 그리는 조건부 자식은 빠진다).

## 간격

- 경로 링크의 최소 너비와 높이는 `spacing.lg`(기본 24px)다.
- 항목과 구분자 사이는 `spacing.xs`.
- 포커스 링을 위해 링크 모서리는 `radius.sm`.
- 글자는 `text.body-sm`, 구분자는 `color.fg.disabled`.

```pottery-rules
{
  "Breadcrumb": { "gap": "spacing.xs" },
  "BreadcrumbLink": { "border-radius": "radius.sm" }
}
```
