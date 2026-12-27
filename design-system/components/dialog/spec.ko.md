# Dialog

하단 동작은 가용 너비 안에서 줄어들 수 있다. 긴 사용자 정의 레이블은 줄바꿈을 허용하고 글자 두 배에서 마지막 동작을 확인한다.

현재 화면 위에서 짧은 입력이나 확인을 받는다.

## 사용자가 정하는 내용

목적, 제목, 본문, 첫 초점, 완료·취소 동작을 정한다. 닫을 때 작성 중인 내용을 어떻게 처리할지 결정한다.

## 사용

DialogContent의 `classNames`로 backdrop, viewport, popup, scroll을 꾸밀 수 있다. 초점 이동과 스크롤을 확인한다.

- 지금 하던 작업을 잠시 멈추는 짧은 작업에 쓴다. 입력 몇 개, 선택 하나, 확인 같은 것이다.
- 긴 편집은 Sheet(모바일은 Drawer)나 별도 화면을 쓴다. 되돌릴 수 없는 작업은 AlertDialog를 쓴다.
- 닫기 버튼과 `Escape`로 항상 닫을 수 있어야 한다. DialogContent 안에 DialogClose를 둔다.

## 변형

DialogContent의 `size`(sm, md, lg)에 따라 최대 너비는 24, 32, 44rem이다. Default의 dismissible은 바깥 클릭으로 닫을지 정한다. Esc와 취소는 계속 사용할 수 있다.

- `flush` — DialogContent에 `flush`. 패딩이 없어 내용이 가장자리까지 닿는다(CommandDialog가 쓴다). `className`의 `p-0`은 대화상자 자체 패딩과 충돌하므로 대신 이것을 쓴다.
- `still` — DialogContent에 `still`. 팝업이 커지지 않고 흐려지기만 한다. 키보드로 하루에도 여러 번 여는 대화상자에 쓴다(CommandDialog가 쓴다).

## 좁은 화면

작은 질문은 `<DialogContent size="sm">`로 만든다. 폭 클래스는 넣지 않는다. `max-w-sm`은 다이얼로그의 크기가 아니라 Tailwind의 24rem이고, `w-sm`은 간격 토큰이라 패널 전체를 잘라낸다. 크기 변경 전후에 제목과 마지막 동작을 확인한다.

360×280에서 글자를 키우고 제목, 마지막 입력과 최종 동작을 양방향으로 확인한다. ScrollArea를 추가하기 전에 대화상자의 스크롤을 활용한다. 고정 막대와 초점 복귀도 본다. 입력칸에 초점을 둔 채 높이를 줄인다. 입력칸이 들어갈 공간이 있으면 문서를 스크롤하지 않고도 전체가 보여야 한다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — `defaultOpen` 또는 `open`. 배경이 어두워지고 팝업이 커지며 나타난다 → `Open`

## 모션

- 배경은 `transition-duration.slow` 동안 흐려지며 나타난다. DialogContent는 같은 시간 동안 `ease.out`으로 흐려지며 `motion.scale-enter`부터 커진다. 사라질 때는 둘 다 더 짧게(`transition-duration.normal`) 사라진다. `still`을 주면 팝업은 커지지 않고 흐려지기만 한다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 둘 다 흐려지기만 한다.

## 접근성

- 역할: DialogContent는 모달 `role="dialog"`로 렌더링된다. DialogTitle이 이름(`aria-labelledby`), DialogDescription이 설명(`aria-describedby`)이 된다. 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`가 붙은 `<button>`이다.
- 키보드: 트리거에서 `Enter`나 `Space`로 연다. 열려 있는 동안 `Tab`과 `Shift+Tab`은 대화상자 안에서만 돈다. `Escape`로 닫고, 배경을 눌러도 닫힌다.
- 포커스: 열리면 첫 번째 포커스 가능한 요소, 보통 첫 입력 필드로 간다. 닫히면 트리거로 돌아온다. 뒤쪽 페이지는 비활성이 되고 스크롤이 잠긴다.
- 이름: DialogTitle은 항상 넣는다. 입력 필드마다 레이블을 단다(Field 또는 `aria-label`).
- 필수 부품: DialogContent 안의 DialogTitle. 없으면 Drift의 `complete-composition`이 보고한다. 보이는 제목이 맞지 않을 때만 대신 `aria-label`이나 `aria-labelledby`로 이름을 준다.

## 간격

- 내용은 팝업 패딩 안쪽에서 스크롤한다. 좁은 화면에서는 패딩을 `spacing.sm`으로 줄여 본문 공간을 확보한다. 본문을 스크롤하는 동안 제목과 작업 버튼을 볼 수 있다. 현재 글자 크기에서 사용 가능한 높이가 28rem 미만이면 제목과 작업 버튼도 본문과 함께 스크롤한다. 키보드 포커스가 고정 영역에 가려지지 않도록 한다. 작업 버튼은 너비가 부족하면 문서 순서대로 다음 줄에 놓인다.
- DialogContent는 패딩 `spacing.lg`, 모서리 `radius.lg`, 그림자 `shadow.modal`, 기본 너비는 최대 32rem이다. 화면 가장자리와는 `spacing.md`만큼 띄운다.
- DialogTitle은 스크롤 중 본문이 제목에 붙지 않게 아래쪽에 `spacing.xs` 패딩을 둔다.
- DialogFooter는 본문 아래에 `spacing.md`만큼 띄우고 위쪽에 `spacing.xs` 패딩을 둔다. 버튼은 `spacing.sm` 간격으로 오른쪽에 정렬한다.
- 배경은 `color.overlay`.

```pottery-rules
{
  "DialogContent": { "padding": "spacing.lg", "border-radius": "radius.lg" },
  "DialogTitle": { "padding-bottom": "spacing.xs" },
  "DialogFooter": { "margin": "spacing.md", "padding-top": "spacing.xs", "gap": "spacing.sm" }
}
```
