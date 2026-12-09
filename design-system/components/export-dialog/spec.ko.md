# Export Dialog

목록의 행을 파일로 내보내는 대화상자. 어떤 행과 열을 넣을지, 개인정보라면 왜 내보내는지와 어떤 비밀번호로 잠글지를 받는다. 대화상자는 흐름을 맡고, 파일은 제품이 만든다.

## 사용

- 행을 다른 곳으로 가져가는 목록·대기열 페이지에 쓴다. 택배사에 넘길 회수 목록, 정산용 스프레드시트 같은 경우다. 한국 백오피스에서는 흔히 '엑셀 다운로드'라고 부르지만, 내장 문구는 '내보내기'다. 형식(xlsx, csv)은 제품이 정하고, 원하면 문구에 이름을 넣는다.
- `scopes`는 내보낼 행 묶음과 건수다. `page`(이 페이지), `filtered`(검색 결과 전체), `selected`(선택한 행)에는 내장 이름이 있고, 다른 `value`에는 `label`이 필요하다. `count: 0`인 범위는 보이지만 고를 수 없다. `defaultScope`가 없으면 행이 있는 `selected`를, 없으면 행이 있는 첫 범위를 고른다.
- `columns`는 파일에 넣을 수 있는 열이다. `defaultSelected: false`가 아니면 모두 체크된 채로 연다. 적어도 하나는 체크해야 한다.
- `sensitive`는 기본으로 꺼져 있다. 법이나 정책이 요구하는 곳에서 켠다(ISMS-P는 개인정보를 내려받을 때 사유를 남기도록 한다). `reason`은 사유를, `password`는 규칙 안내와 확인 입력이 붙은 파일 비밀번호를 받는다. 개인정보가 담긴 열에 `personal: true`를 표시하면 그 열이 하나라도 체크됐을 때만 묻는다. 표시한 열이 없으면 항상 묻는다.
- `onExport({ scope, columns, reason, password, signal })`가 파일을 만들고, `password`가 있으면 그것으로 암호화하고, `reason`을 기록하고, 다운로드를 시작한다. 끝나면 resolve, 실패하면 reject한다. 멈추기를 누르거나 대화상자를 닫으면 `signal`이 중단된다. `{ download }`로 resolve하면 브라우저가 첫 다운로드를 막았을 때를 위해 '다시 받기'를 보인다.
- 기본(영문과 숫자를 섞어 8자 이상)과 다른 규칙: `password={{ check, hint, invalid }}`. 기본 문구는 기본 규칙을 설명하므로 `check`와 함께 `hint`, `invalid`도 넘긴다.
- 한 건의 출력물이나 몇 분씩 걸리는 내보내기에는 쓰지 않는다. 그런 건 서버의 작업으로 돌리고 파일이 어디에 생길지 알려 준다. 대화상자를 열어 둔 채 기다리게 하지 않는다.

## 변형

- `plain` — 행과 열만 → `Open`
- `sensitive` — 사유와 파일 비밀번호까지 → `Sensitive`
- `custom-trigger` — `trigger`가 기본 보조 버튼을 대신한다. 이름은 그 버튼의 자식이나 `labels.trigger`가 정한다 → `CustomTrigger`

## 상태

- `default` — 닫힘. 여는 버튼만 보인다 → `Default`
- `open` — 건수가 붙은 행 범위, 그 아래 '모든 열' 부모 체크박스와 열 목록 → `Open`
- `empty-scope` — 행이 없는 범위는 비활성이고 다른 범위가 골라져 있다 → `EmptyScope`
- `invalid` — 사유나 비밀번호를 비우거나 열을 하나도 고르지 않고 내보내기를 눌렀다. 각 필드가 고칠 점을 `color.danger.fg`로 말하고, 포커스가 첫 필드로 간다 → `Invalid`
- `exporting` — 필드가 잠기고, 버튼이 '내보내는 중…'으로 바뀌어 포커스를 지키고, 스피너 옆에 몇 건을 파일로 만드는지 보이고, 닫기 대신 멈추기가 나온다 → `Exporting`
- `stopped` — 멈추기로 `signal`을 중단했다. 안내가 그렇다고 말하고 버튼으로 다시 내보낼 수 있다 → `Stopped`
- `failed` — `onExport`가 reject했다. 위험 알림이 다음 행동을 말하고, 고른 내용은 그대로이며, 버튼은 '다시 시도'가 된다 → `Failed`
- `done` — 폼 대신 성공 안내가 보인다. 건수, 파일이 있는 곳, 비밀번호가 있으면 그것으로 연다는 것. 포커스는 닫기로 간다 → `Done`

## 접근성

- 역할: 대화상자는 제목으로 이름 붙은 모달 `role="dialog"`. 행 범위는 라디오 그룹, 열은 체크박스 그룹이고, 각각 보이는 제목으로 이름 붙은 `role="group"` 안에 있다. 개인정보 부분은 안내문으로 설명되는 그룹이다. 실패는 `role="alert"`, 완료와 멈춤은 `role="status"`이고 각각 제목으로 이름 붙는다.
- 키보드: 여는 버튼에서 `Enter`나 `Space`로 연다. `Tab`으로 행 그룹, 체크박스, 필드, 버튼을 오가고, 화살표로 행 범위를 바꾸고, `Space`로 열을 체크한다. 비밀번호 필드에서 `Enter`는 내보낸다. 사유는 textarea라서 `Enter`가 줄을 바꿀 뿐이고, IME 조합 중에 내보내지 않는다. `Escape`로 닫고, 내보내는 중에 닫으면 `signal`이 중단된다.
- 포커스: 열면 골라진 행 범위로 간다. 잘못된 채로 내보내면 고칠 첫 필드로 가고, 그 필드는 `aria-describedby`와 `aria-invalid`로 오류를 알린다. 내보내는 중에는 내보내기 버튼(`focusableWhenDisabled`)에 머물고, 멈춘 뒤에도 거기로 돌아온다. 완료되면 닫기로 간다. 닫으면 여는 버튼으로 돌아온다.
- 이름: 모든 필드에 보이는 레이블이 있고, 비밀번호 규칙은 필드와 함께 읽힌다.
- 내장 문구: 영어가 기본이다. 바꿀 항목만 `labels`로 넘긴다. 건수는 `locale`에 맞게 서식이 붙은 채("1,284") 들어오므로 함수는 자리만 정한다. 예: `` labels={{ submit: (n) => `${n}건 내보내기`, scopeCount: (n) => `${n}건`, scopes: { page: "이 페이지", filtered: "검색 결과 전체", selected: "선택한 행" } }} ``. `exportDialogLabels`가 영어 기본값을 내보낸다. 스토리에 한국어 전체 묶음이 있다.

## 간격

- DialogContent의 안쪽 여백과 푸터는 Dialog와 같다. 본문은 설명 아래 `spacing.md`에 놓이고, 행·열·개인정보 그룹 사이는 `spacing.lg`.
- 그룹 안에서 제목과 선택지 사이는 `spacing.xs`. 열은 한 줄, `md`부터 두 줄이고 사이는 `spacing.md`. 각 필드는 레이블, 입력, 규칙, 오류 사이가 `spacing.2xs`.
- 개인정보 그룹은 위에 `color.line.default` 선과 `spacing.lg`를 두고, 필드 사이는 `spacing.md`.
- 내용이 화면보다 길면 대화상자가 화면 안에서 스크롤된다.

```pottery-rules
{
  "ExportDialog": { "gap": "spacing.lg" }
}
```
