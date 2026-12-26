# Tree

가지를 펼치고 접는 계층 목록이며 화살표 키로 이동한다. MUI·Ant Design을 참고해 추가했다.

## 사용자가 정하는 내용

안정적인 노드 ID와 계층, 선택과 열기 방식을 정한다. 독립된 내용 영역은 Accordion을 쓴다.

## 사용

- 상품 카테고리나 폴더처럼 여러 단계로 이어지는 계층을 둘러보고 고를 때 쓴다.
- 단계가 없는 목록(일반 목록이나 Table)이나 사이트 내비게이션(Sidebar)에는 쓰지 않는다. 내용 구역 몇 개를 접을 때는 Accordion을 쓴다.
- 계층 전체를 `items`로 넘긴다. Tree는 펼쳐진 가지만 그린다.
- Tree는 선택을 `onSelect`로 알리고, `selected`로 받은 id의 항목을 강조한다. 강조를 옮기려면 `selected`를 직접 바꾼다.
- 선택이 보이도록 `selected`의 상위 가지는 처음과 `selected`가 바뀔 때 저절로 펼쳐진다. 직접 접은 가지는 그때까지 접힌 채로 있다. `defaultExpanded`에는 그 밖의 가지를 넣는다.

## 변형

없음. 깊이는 데이터에서 정해지고 단계마다 1.25rem씩 들여 쓴다.

## 좁은 화면

깊은 가지와 긴 이름을 확인한다. 활성 노드를 보이게 하고 가지를 접을 때 부모로 초점을 돌린다.

## 상태

- `default` — `defaultExpanded`에 있는 가지는 열린 채로, 나머지는 닫힌 채로 시작한다 → `Default`
- `expanded` — `aria-expanded="true"`인 가지. 화살표가 90° 돌고 자식이 보인다 → `Default`
- `collapsed` — 모든 가지가 닫힌 상태(`defaultExpanded`가 비어 있고 가지 안에 선택이 없음) → `Collapsed`
- `selected` — `selected`의 id를 가진 항목에 `aria-selected="true"`가 붙고 배경 `color.primary.subtle`, 글자 `color.primary.default`가 된다 → `Default`
- `focus-visible` — 키보드로 포커스한 항목 안쪽에 그리는 포커스 링 → `FocusVisible`
- `selected-in-closed-branch` — `selected`가 `defaultExpanded`에 없는 가지 안에 있다. 상위 가지가 펼쳐지고 그 항목이 `Tab` 포커스를 받는다 → `SelectedInClosedBranch`
- hover는 항목 배경을 `color.surface.muted`로 바꾼다. 포인터 상호작용이라 스토리가 없다. 클릭하면 항목에 포커스가 가고, 가지를 펼치거나 접고, `onSelect`를 부른다.

## 접근성

- 역할: `role="tree"`와 `role="treeitem"` 행. 행마다 `aria-level`, `aria-selected`가 있고 자식이 있으면 `aria-expanded`도 있다. 행은 평평한 목록이고 중첩은 `aria-level`로 나타낸다.
- 이름: Tree에 `aria-label`을 준다. 각 항목의 이름은 `label`이고 화살표 아이콘은 `aria-hidden`인 인라인 SVG다.
- 키보드: `Tab`으로 들어오면 선택된 항목(선택이 없으면 첫 항목)에 포커스가 오고, 다음 `Tab`으로 트리를 벗어난다. `↓`와 `↑`는 다음, 이전 보이는 항목으로 간다. `→`는 닫힌 가지를 펼치고, 열린 가지에서는 첫 자식으로 간다. `←`는 열린 가지를 접고, 그 밖에는 부모로 간다. 오른쪽에서 왼쪽으로 쓰는 글에서는 `←`와 `→`가 서로 바뀐다. `Enter`와 `Space`는 `onSelect`를 부른다. `Home`과 `End`는 보이는 첫 항목과 마지막 항목으로 간다. 글자를 치면 그 글자로 시작하는 다음 보이는 항목으로 가고, 0.5초 안에 친 글자는 이어서 찾으며, 같은 글자를 다시 치면 다음 항목으로 넘어간다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 안쪽으로 2px. 펼치거나 접어도 포커스는 그 항목에 남는다.

## 간격

- 기본 들여쓰기 0.5rem(`spacing.xs`의 값) 뒤에 단계마다 1.25rem씩 더 들여 쓴다.
- 행은 위아래 패딩 `spacing.2xs`, 끝쪽 `spacing.xs`, 화살표와 레이블 사이 `spacing.xs`, 모서리 `radius.sm`.

```pottery-rules
{
  "Tree": { "padding": "spacing.2xs", "gap": "spacing.xs", "border-radius": "radius.sm" }
}
```
