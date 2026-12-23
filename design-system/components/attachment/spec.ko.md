# Attachment

메시지에 붙인 파일. 형식, 이름, 크기, 올리는 진행률, 그리고 필요하면 제거 버튼을 보여 준다.

## 사용자가 정하는 내용

파일 설명, 진행 정보 출처와 허용할 동작을 정한다. 새 파일 선택은 FileUpload가 맡는다.

## 사용

- 사용자가 메시지나 프롬프트에 붙인 파일에 쓴다. 보내기 전과 후 모두 쓸 수 있다.
- 올리는 중에는 진행률을, 끝나면 크기를 보여 준다. 올리는 동안 `progress`(0–100)를 주고, 끝나면 빼거나 100을 준다.
- 사용자가 아직 파일을 뺄 수 있을 때 `onRemove`를 준다. 올리는 중에 제거하면 업로드도 취소해야 한다.
- 파일을 고르는 데는 쓰지 않는다. FileUpload를 쓴다. 문서 목록의 다운로드 링크에도 쓰지 않는다. 링크나 Item을 쓴다.

## 변형

- `removable` — `onRemove`를 주면 끝에 제거 버튼이 붙는다. 인라인 SVG ✕다

## 좁은 화면

긴 파일명과 확장자, 삭제 동작을 함께 본다. 전체 이름을 확인할 수 있게 한다.

## 상태

- `default` — 다 올라간 상태. 이름 아래에 크기가 보인다 → `Default`
- `uploading` — `progress`가 100 미만. `Uploading 42%`라고 쓰고(`labels`로 바꾸면 `올리는 중 42%`), 아래 가장자리를 따라 `color.primary` 막대가 찬다
- `no-extension` — `README`처럼 확장자가 없는 이름. 배지에 파일 아이콘을 보여 준다 → `NoExtension`
- `focus-visible` — 키보드로 제거 버튼에 포커스했을 때의 포커스 링 → `FocusVisible`
- 제거 버튼에 hover하면 아이콘이 `color.fg.subtle`에서 `color.fg.default`로 진해진다. 포인터 상호작용이라 스토리가 없다.

## 접근성

- 역할: 일반 `<div>`. 제거 컨트롤은 네이티브 `<button type="button">`이다. 진행 막대는 장식이고, 진행률은 텍스트 줄에서 읽힌다.
- 키보드: `Tab`으로 제거 버튼에 가고, `Enter`와 `Space`로 `onRemove`를 부른다. `onRemove`가 없으면 탭 순서에 들어가지 않는다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 제거하면 버튼이 사라지므로 포커스를 알맞은 곳(다음 첨부 파일이나 메시지 입력란)으로 옮긴다.
- 이름: 제거 버튼의 `aria-label`에 파일 이름이 들어간다(기본값 `Remove 주문내역_1207.xlsx`). 첨부 파일이 여러 개여도 서로 구별된다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("올리는 중 42%", "<이름> 제거"). 바꿀 항목만 `labels`로 넘긴다.
- `autoFocus`를 주면 마운트할 때 제거 버튼에 포커스한다.

## 간격

- 패딩은 `spacing.sm`이고, 형식 배지, 텍스트, 제거 버튼 사이도 `spacing.sm`.
- 형식 배지는 `spacing.control-md` 정사각형에서 확장자에 맞게 커진다. 모서리는 `radius.sm`이다. 카드가 좁으면 이름과 크기를 버튼 아래에 표시한다. 카드는 `radius.md`에 `color.line.default` 테두리.
- 제거 버튼은 `spacing.control-sm` 정사각형이다.

```pottery-rules
{
  "Attachment": { "padding": "spacing.sm", "gap": "spacing.sm" }
}
```
