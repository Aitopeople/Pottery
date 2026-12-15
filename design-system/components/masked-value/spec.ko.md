# Masked value

개인정보 값(휴대폰 번호, 이메일, 생년월일)을 가려 두었다가, 사용자가 보겠다고 하고 제품이 허락하면 보여 준다. 보기가 거부되면 그렇다고 말하고 값은 가린 채로 둔다.

## 사용자가 정하는 내용

가린 표시와 서버 권한 확인을 정한다. 현재 클라이언트가 받아도 되는 값만 전달한다.

## 사용

- `value`가 바뀌면 값을 다시 가리고 진행 중인 확인 결과를 무시한다. 서로 다른 레코드의 값이 같아도 권한을 따로 확인하도록 레코드와 필드별로 고유한 `key`를 준다. React 요소를 `value`로 넘길 때는 내용이 그대로면 같은 요소를 유지한다.
- 필요할 때만 봐야 하는 개인정보를 백오피스 화면에 보여 줄 때 쓴다. 회원 상세 페이지의 DescriptionList 값 자리 같은 곳이다.
- `masked`는 가려진 동안 보이는 값이다. 가능하면 서버에서 가려서, 허락될 때만 전체 값이 페이지에 오게 한다("010-****-5079"). `maskedLabel`은 같은 내용을 스크린 리더에 말한다("가려짐, 끝자리 5079").
- `onReveal`에서 제품이 정한다. 권한을 확인하고, 법이나 정책이 요구하면 열람 기록을 남기고, `true`나 `false`로 끝낸다. 보기를 누를 때마다 실행되므로 열람마다 기록할 수 있다.
- `name`("휴대폰 번호")을 넘겨, 보기 버튼이 무엇을 보여 주는지 함께 들리게 한다.
- 사용자가 입력하는 비밀번호나 비밀값(보기 토글이 있는 입력), 사용자가 볼 일이 없는 데이터 숨기기(페이지에서 빼야 한다)에는 쓰지 않는다.

## 변형

- `in-description-list` — DescriptionList 값으로, 한 페이지에 여러 개를 두고 각각 따로 본다 → `InDescriptionList`

## 좁은 화면

가리기 전후 폭, 거부 안내와 다시 가리는 동작을 확인한다. 숨은 설명에도 민감한 값을 넣지 않는다.

## 상태

- `hidden` — 가린 값과 보기 버튼. 스크린 리더에는 `maskedLabel`이 들린다 → `Default`
- `checking` — `onReveal`이 아직 답하지 않았다. 버튼이 "확인하는 중…"이 되고, 포커스를 유지하며, 다시 누를 수 없다 → `Checking`
- `revealed` — 허락됨. 전체 값이 보이고 보기 자리에 숨기기 버튼 → `Revealed`
- `refused` — `onReveal`이 `false`로 끝났다. 값은 가린 채로, 권한이 없다는 줄이 `color.danger.fg`로 보인다 → `Refused`
- `failed` — `onReveal`이 실패했다. 값은 가린 채로, 확인하지 못했다는 줄이 보이고, 보기를 누르면 다시 시도한다 → `Failed`
- 호버하면 고스트 버튼이 `color.surface.muted`로 물든다.

## 접근성

- 역할: 값, Button, 상태 줄을 감싼 `group`이고 `name`으로 이름 붙는다.
- 가린 동안 가린 글자는 `aria-hidden`이고, 스크린 리더에는 별표 대신 `maskedLabel`(기본 "Hidden")이 들린다. 값은 polite 라이브 영역에 있어서, 보이면 값을 읽고 다시 가리면 "Hidden"을 읽는다.
- 거부나 실패는 언제나 문서에 있는 `role="status"` 줄을 채우므로 알려진다.
- 키보드: Tab으로 버튼에 간다. Enter나 Space로 보이고 가린다. 어느 상태에서나 포커스는 버튼에 머문다. 확인하는 동안은 `aria-disabled`지만 포커스는 받을 수 있다.
- 내장 문구: 영어가 기본값(`Show`, `Hide`, `Checking…`, `Hidden`, 거부와 실패 문장)이다. 바꿀 항목만 `labels`로 넘긴다. 예: `{ reveal: "보기", hide: "숨기기", checking: "확인하는 중…", hidden: "가려짐", refused: "볼 수 있는 권한이 없어요.", failed: "권한을 확인하지 못했어요. 다시 시도해 주세요." }`.

## 간격

- 값과 버튼 사이 `spacing.xs`, 상태 줄 위 `spacing.3xs`. 버튼은 고스트 Button `size="sm"`이고, 줄이 글자 높이를 지키도록 `spacing.2xs`만큼 당겨 둔다.
- 값은 `text.body-sm` `color.fg.default`에 고정폭 숫자, 상태 줄은 `text.label-sm` `color.danger.fg`.

```pottery-rules
{
  "MaskedValue": { "gap": "spacing.xs" }
}
```
