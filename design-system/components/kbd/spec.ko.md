# Kbd

단축키 안내에서 키보드 키 하나를 보여 준다. 키마다 Kbd 하나.

## 사용자가 정하는 내용

운영체제에 맞는 실제 키 조합을 정한다. 키 조합 외에 직접 실행할 수 있는 동작을 둔다.

## 사용

- 안내 문구, 툴팁, 메뉴에서 단축키를 보여 줄 때 쓴다: `검색 <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>`.
- 키마다 Kbd를 하나씩 쓰고 나란히 둔다. 조합 전체를 Kbd 하나에 넣지 않는다.
- 코드나 사용자가 입력할 값에는 쓰지 않는다. Code(Typography)나 CodeBlock을 쓴다.
- 버튼으로 쓰지 않는다. Kbd는 키를 설명할 뿐 누르면 아무 일도 일어나지 않는다.

## 변형

없음. 키 이름을 children으로 쓴다(`Ctrl`, `K`, `Enter`).

## 좁은 화면

가능하면 한 조합을 함께 둔다. 단축키 안내가 들어가지 않아도 보이는 동작을 유지한다.

## 상태

- `default` — 단축키 안내 속의 키 → `Shortcut`
- Kbd에는 상호작용 상태가 없다.

## 접근성

- 역할: 네이티브 `<kbd>`. ARIA 역할 없이 텍스트로 읽힌다.
- 키보드: 없음. Kbd는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: 키 이름이 차례로 읽힌다("Ctrl K"). 스크린 리더가 분명히 읽는 단어를 쓴다(⌃ 기호만 쓰지 말고 `Ctrl`).
- 단축키를 보여 준다고 단축키가 생기지는 않는다. 보조 기술이 알릴 수 있도록 단축키가 실행하는 컨트롤에 `aria-keyshortcuts`를 준다.

## 간격

- 좌우 패딩은 `spacing.2xs`. 높이와 최소 너비가 1.375rem이라 글자 하나면 정사각형이 된다.
- 모서리 `radius.sm`, 테두리 `color.line.strong`(아래쪽 2px), 표면 `color.surface.subtle`.
- 글자는 `font.mono`, `text.label-sm`.
- 한 단축키의 키 사이는 `spacing.2xs`.

```pottery-rules
{
  "Kbd": { "padding": "spacing.2xs", "border-radius": "radius.sm" }
}
```
