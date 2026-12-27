# File Upload

파일 대화상자도 여는 끌어다 놓기 영역과, 고른 파일 목록.

## 사용자가 정하는 내용

허용 형식, 제한, 업로드 서비스와 재시도 방식을 정한다. 일괄 가져오기는 화면에서 Dialog와 진행 표시를 조합한다.

## 사용

- 폼에 파일을 붙일 때 쓴다: 주문 엑셀, 세금계산서, 이미지. MUI·Ant Design을 참고해 추가했다.
- `name`을 주면 나열된 파일이 폼과 함께 제출되고, `required`를 주면 목록이 빈 동안 제출을 막는다. Base UI Form의 `onFormSubmit` 값은 글자이므로 파일은 `onSubmit`의 `FormData`에서 읽는다.
- 그 밖에는 파일을 모으기만 한다. `onFilesChange`가 현재 목록을 받는다. 업로드는 직접 하고, 업로드 진행률은 Progress와 함께 쓴다.
- 고르거나 끌어 놓을 때 같은 `accept`와 `maxSizeMB` 제한을 적용한다. `.csv,application/pdf,image/*`처럼 확장자, MIME 형식, 와일드카드를 쉼표로 구분한다. 서버에서도 파일 내용을 검사한다. 대화상자를 열기 전에 같은 검사를 하려면 `validateFiles(files, options)`가 반환하는 `{ accepted, error }`를 쓴다.
- 여러 파일 중 유효한 파일만 추가하고 거절한 이름을 알린다. 모두 거절하면 기존 목록을 유지하고 `onFilesChange`를 호출하지 않는다. 이미 첨부된 `defaultFiles`는 새 파일 검사를 건너뛴다. 긴 파일 이름은 줄을 바꿔 끝까지 보여 준다.
- 촘촘한 폼에서 작은 파일 하나만 받으면 Field 안의 기본 `<input type="file">`로 충분하다.

## 변형

- `multiple` — 기본값. 고르거나 놓을 때마다 목록에 더한다 → `Default`
- `single` — `multiple={false}`. 유효한 파일 하나만 기존 파일과 바꾼다. 여러 개를 한꺼번에 넣으면 거절한다 → `Single`

## 좁은 화면

끌지 않고도 파일을 고를 수 있게 한다. 거부된 파일명과 이유, 교체 동작을 확인할 수 있게 한다.

## 상태

- `default` — 허용 형식과 크기 제한이 적힌 빈 영역 → `Default`
- `with-files` — 고른 파일이 크기, 삭제 버튼과 함께 아래에 나열된다. `defaultFiles`로 이미 붙은 파일을 준다 → `WithFiles`
- `error` — `maxSizeMB`를 넘는 파일을 거절했다. 파일 이름과 제한이 `color.danger.fg`로 보인다 → `TooLarge`
- `disabled` — `disabled`를 주거나 비활성 fieldset 안에 둔 상태. 영역이 배경 `color.surface.muted`, 글자 `color.fg.disabled`로 바뀌고 탭 순서에서 빠진다. 끌어다 놓은 파일은 받지 않고, 목록의 파일은 남지만 지울 수 없다 → `Disabled`
- `focus-visible` — 키보드로 포커스했을 때 영역의 포커스 링 → `FocusVisible`
- 파일을 끌고 영역 위에 있으면 `data-dragging`이 붙어 테두리 `color.primary.default`, 배경 `color.primary.subtle`이 된다. hover는 `color.surface.muted`로 칠한다. 둘 다 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 영역은 보이는 글자(안내, 형식, 제한)를 이름으로 갖는 네이티브 `<button>`이고, 숨은 네이티브 파일 입력을 연다. `autoFocus`를 주면 마운트할 때 영역에 포커스한다. 나열된 파일마다 "Remove <파일 이름>"이라는 이름의 `<button>`이 있고, 스크린 리더에서 숨긴 인라인 SVG ✕로 그린다. 거절 문구는 `role="alert"`라 나타날 때 읽힌다.
- 키보드: `Tab`으로 영역에 포커스하고 `Enter`나 `Space`로 파일 대화상자를 연다(Space로 페이지가 스크롤되지 않는다). 이어서 `Tab`으로 각 삭제 버튼에 가고 `Enter`나 `Space`로 그 파일을 지운다. 끌어다 놓기에는 키보드 대응이 없고 필요하지도 않다. 대화상자가 같은 일을 한다.
- 포커스: `:focus-visible`에서 영역과 각 삭제 버튼에 `color.focus` 링, 두께 2px, 오프셋 2px. 파일을 지우면 그 자리에 온 파일의 삭제 버튼으로, 마지막 파일을 지웠으면 그 앞 파일의 삭제 버튼으로, 목록이 비면 영역으로 포커스를 옮겨서 포커스가 페이지로 떨어지지 않는다.
- 이름: 영역의 보이는 글자가 이름이 된다. 파일의 용도를 알 수 있게 Fieldset이나 제목 아래에 둔다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다(안내 문구, 제한, 오류, "<파일 이름> 삭제"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 영역, 오류 문구, 목록 사이는 `spacing.sm`.
- 영역: 상하 패딩 `spacing.xl`, 좌우 패딩 `spacing.md`, 줄 사이 `spacing.2xs`, `radius.lg`, `color.line.strong` 점선 테두리.
- 제거 버튼은 `spacing.control-sm` 정사각형이다.
- 파일 목록: 크기는 B, KB, MB로 적는다. 행 사이 `spacing.2xs`. 각 행은 상하 패딩 `spacing.xs`, 좌우 패딩 `spacing.sm`, 이름과 크기 사이 `spacing.sm`, `radius.md`.

```pottery-rules
{
  "FileUpload": { "gap": "spacing.sm" }
}
```
