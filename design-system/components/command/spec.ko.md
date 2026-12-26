# Command

검색해서 명령을 실행하거나 항목으로 이동하는 팔레트. cmdk 기반이다.

## 사용자가 정하는 내용

허용 동작, 검색어, 단축키와 목적지를 정한다. 필드 값을 입력할 때는 Combobox를 쓴다.

## 사용

- 기능이 많은 도구에서 빠르게 이동하고 실행하는 데 쓴다: "주문 목록으로 이동", "엑셀로 내보내기", 주문번호.
- 전역 팔레트는 CommandDialog로 만든다. macOS에서는 ⌘K, 그 밖에서는 Ctrl+K로 열려면 `useCommandShortcut(() => setOpen(true))`를 부른다 → `Shortcut`. 여는 일만 한다. 열린 동안 Ctrl+K는 cmdk의 "이전 항목"으로 남고 `Escape`로 닫는다. 한글 자판을 켠 상태에서도 열린다.
- 폼 값을 고르는 데는 쓰지 않는다. Combobox를 쓴다. 기능에 닿는 유일한 길로 쓰지 않는다. 같은 동작을 다른 곳에도 보이는 컨트롤로 둔다.
- 항목은 CommandGroup의 `heading`으로 묶고, 짧게 쓴다. 동작은 동사로 시작한다.

## 변형

- `inline` — 페이지나 팝오버 안에 둔 Command → `Default`
- `dialog` — CommandDialog. 같은 팔레트를 패딩 없는 모달 Dialog에 담는다 → `Dialog`

## 좁은 화면

목록을 스크롤할 때 검색어와 현재 결과를 보이게 한다. 결과 없음과 키보드로 마지막 선택을 확인한다.

## 상태

- `default` — 첫 번째로 맞는 항목이 선택돼 있다(`color.surface.muted`) → `Default`
- `empty` — 맞는 항목이 없다. CommandEmpty가 `color.fg.subtle`로 보인다 → `Empty`
- `disabled` — CommandItem의 `disabled`. 글자가 `color.fg.disabled`가 되고, 화살표 키와 Enter가 건너뛴다 → `Disabled`
- `focus-visible` — 입력에 포커스가 있다. 입력 안쪽으로 `color.focus` 링(두께 2px)이 그려지고, 선택된 항목이 목록에서의 위치를 보여 준다 → `FocusVisible`
- 항목에 포인터를 올리면 그 항목이 선택된다. 포인터 상호작용이라 스토리가 없다.

## 모션

- CommandDialog는 `still` Dialog로 열린다. 배경과 팔레트가 커지지 않고 흐려지기만 한다(나타날 때 `transition-duration.slow`, 사라질 때 `transition-duration.normal`). 키보드로 하루에도 여러 번 여는 팔레트는 움직이지 않아야 하기 때문이다. 페이지 안에 놓인 Command는 움직이지 않는다.
- 움직임이 없으므로 동작 줄이기에서도 같다.

## 접근성

- 역할: 입력은 `listbox`를 제어하는 `role="combobox"`다. 항목은 `aria-selected`를 가진 `option`이고, 제목으로 이름 붙은 `group` 안에 있다. CommandEmpty는 비활성 `option`으로 렌더링돼 "결과 없음" 문구가 목록의 일부가 된다. CommandSeparator는 장식이다(`aria-hidden`).
- 키보드: `Tab`으로 입력에 포커스한다. 글자를 치면 항목이 걸러진다. 한국어처럼 IME로 글자를 조합하는 동안에는 조합이 끝난 뒤에 거른다(Android 자판에서는 바뀔 때마다 거른다). `ArrowDown`/`ArrowUp`(또는 `Ctrl`+`N`/`Ctrl`+`P`, `Ctrl`+`J`/`Ctrl`+`K`)으로 선택을 옮기고, 비활성 항목은 건너뛴다. 끝에서 처음으로 돌아가지 않는다. `Home`/`End`로 처음이나 마지막 항목으로 가고, `Alt`+`ArrowUp`/`ArrowDown`으로 그룹 사이를 건너뛴다. `Enter`로 선택한 항목의 `onSelect`를 실행한다. 한국어처럼 IME로 글자를 조합하는 중에 누른 `Enter`는 조합만 끝내고, Command나 CommandInput에 넘긴 `onKeyDown`에도 닿지 않는다. CommandDialog에서는 `Escape`로 대화상자를 닫는다.
- 포커스: 포커스는 입력에 있고 입력 안쪽 2px에 `color.focus` 링(두께 2px)이 보인다. 선택한 항목은 `aria-activedescendant`로 읽힌다. CommandDialog는 열릴 때 포커스를 입력으로 옮기고, 닫힐 때 연 요소로 돌려준다.
- 이름: Command에 `label`을 준다(cmdk가 입력의 숨은 레이블로 렌더링한다). CommandDialog에 `label`을 주면 대화상자와 입력 모두의 이름이 된다. placeholder는 레이블이 아니다. 목록의 이름은 기본으로 "Suggestions"다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(목록의 스크린 리더 이름, "검색 결과"). 바꿀 항목만 `labels`로 넘긴다(Command나 CommandDialog에). CommandList에 준 `label`이 이보다 앞선다.
- CommandDialog는 DialogContent를 `flush`(패딩 없음)로 그려서 입력과 목록이 대화상자 가장자리까지 닿는다.

## 간격

- Command: `radius.lg`, 테두리 `color.line.default`.
- CommandInput: 높이 `spacing.control-lg`, 좌우 패딩 `spacing.md`, 아래 테두리 `color.line.default`.
- CommandList: 패딩 `spacing.2xs`, 최대 18rem 높이까지 늘고 그다음은 스크롤한다.
- CommandGroup 제목: 상하 패딩 `spacing.2xs`, 좌우 패딩 `spacing.sm`, `text.label-sm`.
- CommandItem: 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`, 아이콘과 글자 사이 `spacing.xs`, `radius.md`.
- CommandEmpty: 상하 패딩 `spacing.md`, 좌우 패딩 `spacing.sm`. CommandSeparator: 위아래 `spacing.2xs`.

```pottery-rules
{
  "CommandInput": { "padding": "spacing.md", "height": "spacing.control-lg" },
  "CommandList": { "padding": "spacing.2xs" },
  "CommandItem": { "padding": "spacing.sm", "gap": "spacing.xs" }
}
```
