# Sidebar

페이지 레이아웃 패턴의 왼쪽 메뉴다.

## 사용자가 정하는 내용

경로와 현재 위치, 허용 목적지와 저장 여부를 정한다. PageShell로 탐색을 Sheet에 옮길 수 있다.

## 사용

- 제품의 최상위 화면 사이를 오가는 주 내비게이션에 쓰고, 영역별로 묶는다.
- lg 이상에서 펼쳐 둔다. 그보다 좁으면 같은 내용을 페이지 위에 열리는 패널에 넣는다(PageShell처럼 Sheet를 쓰거나 Drawer를 쓴다). Sidebar가 스스로 접히거나 바뀌지는 않는다. 부모 폭에 맞춰 최대 15rem까지 넓어지며 긴 레이블은 줄을 바꾼다.
- 동작(쓰이는 자리의 버튼이나 Toolbar), 현재 화면까지의 경로(Breadcrumb), 한 화면 안의 보기 전환(Tabs)에는 쓰지 않는다.
- 사용자가 있는 화면 하나에만 `active`를 준다.

## 변형

없음. SidebarHeader, SidebarGroup과 SidebarItem을 담은 SidebarContent, SidebarFooter를 조합한다.

## 좁은 화면

낮은 창에서 마지막 목적지에 닿아 본다. 넓힌 뒤 탐색이 중복되지 않고 현재 위치가 맞아야 한다.

## 상태

- `default` — 기본 상태의 항목은 `color.fg.subtle` → `Default`
- `active` — SidebarItem에 `active`를 주면 `aria-current="page"`가 붙고 배경 `color.primary.subtle`, 글자 `color.primary.default`, 중간 굵기가 된다 → `Default`
- `focus-visible` — 키보드로 항목에 포커스했을 때의 포커스 링 → `FocusVisible`
- hover는 항목 배경을 `color.surface.muted`, 글자를 `color.fg.default`로 바꾼다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: Sidebar는 `<aside>`(complementary 랜드마크), SidebarContent는 `<nav>`다. 화면에 `<nav>`가 둘 이상이면 SidebarContent에 `aria-label`을 준다.
- SidebarItem은 네이티브 `<a>`이므로 `href`를 준다. 활성 항목에는 `aria-current="page"`가 붙어 스크린 리더가 현재 화면을 알린다.
- SidebarGroup의 `label`은 시각적인 제목(`<p>`)일 뿐 항목과 연결되지 않는다. 그룹 레이블은 짧게 쓰고, 그것만으로 의미를 전하지 않는다.
- 키보드: `Tab`으로 항목을 차례로 이동하고 `Enter`로 연다. 화살표 키 이동은 없다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.

## 간격

- Sidebar 최대 너비는 15rem, 배경은 `color.surface.subtle`, 오른쪽에 `color.line.default` 테두리.
- SidebarHeader: 패딩 `spacing.md`, 간격 `spacing.xs`.
- SidebarContent: 좌우 패딩 `spacing.sm`, 위아래 패딩 `spacing.xs`, 그룹 사이 `spacing.md`.
- SidebarGroup: 항목 사이 `spacing.3xs`. 레이블은 좌우 패딩 `spacing.sm`, 아래 `spacing.2xs`.
- SidebarItem: 좌우 패딩 `spacing.sm`, 위아래 패딩 `spacing.xs`, 아이콘과 레이블 사이 `spacing.xs`, 모서리 `radius.md`.
- SidebarFooter: 좌우 패딩 `spacing.md`, 위아래 패딩 `spacing.sm`, 위쪽에 `color.line.default` 테두리.

```pottery-rules
{
  "SidebarHeader": { "padding": "spacing.md", "gap": "spacing.xs" },
  "SidebarContent": { "padding": "spacing.sm", "gap": "spacing.md" },
  "SidebarGroup": { "gap": "spacing.3xs" },
  "SidebarItem": { "padding": "spacing.sm", "gap": "spacing.xs", "border-radius": "radius.md" },
  "SidebarFooter": { "padding": "spacing.md" }
}
```
