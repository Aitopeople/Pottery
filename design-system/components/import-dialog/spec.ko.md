# Import Dialog

파일로 여러 행을 한 번에 추가하는 대화상자. 양식을 내려받고, 채운 파일을 고르고, 올리고, 무엇을 가져왔고 무엇을 못 가져왔는지 본다. 대화상자는 흐름을 맡고, 파일을 읽고 행을 저장하는 일은 제품이 한다.

## 사용

- 여러 건을 한 번에 추가하거나 고치는 목록·대기열 페이지에 쓴다. 하루치 반품의 송장번호, 상품 가격표 같은 경우다. 한국 백오피스에서는 흔히 '엑셀 일괄 등록'이라고 부르지만, 내장 문구는 '가져오기'다. 형식은 제품이 정하고 `accept`(`.xlsx,.csv`)로 넘긴다.
- `onDownloadTemplate`이 양식 다운로드를 시작한다. 없으면 양식 단계를 뺀다. `accept`와 `maxSizeMB`는 FileUpload로 가서, 끌어 놓는 영역에 표시된다. 형식과 크기에 맞는 파일 하나만 받는다. 교체할 파일이 거절되면 기존 파일을 유지한다.
- `onImport(file, { signal })`이 파일을 읽고, 저장할 수 있는 행을 저장하고, `{ succeeded, failed, downloadFailures? }`로 resolve한다. `downloadFailures`는 실패한 행을 행마다 사유와 함께 내려받게 해서, 그 파일에서 고쳐 다시 가져오게 한다. 파일 자체를 읽지 못하면(형식이 다름, 깨진 파일, 양식이 아님) `{ unreadable: true, detail? }`로 resolve한다. `detail`은 무엇이 잘못됐는지를 제품의 말로 적는다. 업로드 자체가 실패했을 때만 reject한다. 멈추기를 누르거나 대화상자를 닫으면 `signal`이 중단된다. 그전에 저장된 행을 남길지는 제품이 정하므로, 멈춤 안내는 목록을 확인하라고 말한다.
- 행이 없는 파일(`succeeded`와 `failed`가 모두 0)은 성공이 아니라 가져올 것이 없는 것으로 보인다.
- 페이지에 끌어 놓은 `defaultFile`도 형식과 크기를 검사한다. 거절되면 제한에 맞는 파일을 다시 고른다. 가져오는 중에도 파일 이름 전체를 보여 준다.
- 레코드의 일부인 파일(주문에 붙는 세금계산서)에는 쓰지 않는다. 그건 폼 안의 FileUpload다. 몇 분씩 걸리는 가져오기도 아니다. 서버 작업으로 돌리고 결과를 나중에 볼 곳에 알린다.

## 변형

- `with-template` — 양식 단계, 그다음 파일 → `Open`
- `no-template` — `onDownloadTemplate` 없이 파일만 → `NoTemplate`

## 상태

- `default` — 닫힘. 여는 버튼만 보인다 → `Default`
- `open` — 아직 고른 파일이 없다 → `Open`
- `with-file` — 파일을 골라 끌어 놓는 영역 아래에 보인다 → `WithFile`
- `required` — 파일 없이 '파일 가져오기'를 눌렀다. 끌어 놓는 영역 아래에 `color.danger.fg`로 안내가 나오고 포커스가 그 영역으로 간다 → `Required`
- `importing` — 파일 행에 스피너가 돌고, 버튼이 '가져오는 중…'으로 바뀌어 포커스를 지키고, 닫기 대신 멈추기가 나온다 → `Importing`
- `stopped` — 멈추기로 `signal`을 중단했다. 정보 안내가 이미 저장된 행이 있을 수 있다고 말하고, 파일은 그대로 골라져 있다 → `Stopped`
- `failed` — `onImport`가 reject했다. 위험 알림이 다음 행동을 말하고, 파일은 그대로이며, 버튼은 '다시 시도'가 된다 → `Failed`
- `unreadable` — 파일을 읽지 못했다. 위험 알림이 양식을 안내하거나 `detail`을 보이고, 끌어 놓는 영역이 다시 비고 포커스를 받는다 → `Unreadable`
- `empty-file` — 파일에 행이 없었다. 위험 알림, 그리고 끌어 놓는 영역이 다시 빈다 → `EmptyFile`
- `succeeded` — 모든 행을 가져왔다. 건수가 붙은 성공 안내, 포커스는 닫기 → `Succeeded`
- `partial` — 일부 행이 실패하면 두 건수가 붙은 경고를 보여 준다. `downloadFailures`를 제공했을 때만 내려받기 안내와 버튼이 보인다. 다른 파일을 가져오거나 닫을 수 있다 → `Partial`
- `all-failed` — 한 행도 가져오지 못했다. 같은 행동에 위험 안내 → `AllFailed`

## 접근성

- 역할: 대화상자는 제목으로 이름 붙은 모달 `role="dialog"`. 단계마다 `h3`로 이름 붙은 `section`이다. 끌어 놓는 영역은 FileUpload의 `role="button"`. 실패와 부분 결과는 `role="alert"`, 성공과 멈춤은 `role="status"`이고 각각 제목으로 이름 붙는다.
- 키보드: 여는 버튼에서 `Enter`나 `Space`로 연다. `Tab`으로 양식 버튼, 끌어 놓는 영역, 고른 파일의 삭제 버튼, 푸터를 오간다. 끌어 놓는 영역에서 `Enter`나 `Space`로 파일 대화상자를 연다. `Escape`로 닫고, 올리는 중에 닫으면 `signal`이 중단된다.
- 포커스: 열면 첫 버튼(양식, 또는 끌어 놓는 영역)으로 간다. 파일 없이 '파일 가져오기'를 누르면 끌어 놓는 영역으로 간다. 올리는 중에는 가져오기 버튼(`focusableWhenDisabled`)에 머물고, 멈추거나 업로드가 실패한 뒤에도 거기로 돌아온다. 파일이 비워지면(읽지 못함, 행 없음, 다른 파일 가져오기) 빈 끌어 놓는 영역으로 간다. 결과에서는 '실패한 행 내려받기'로, 실패 파일이 없으면 '다른 파일 가져오기'로, 모두 성공했으면 닫기로 간다. 닫으면 여는 버튼으로 돌아온다.
- 이름: 단계 제목이 각 부분의 쓰임을 말하므로 끌어 놓는 영역의 문구에 맥락을 더할 필요가 없다.
- 내장 문구: 영어가 기본이다. 바꿀 항목만 `labels`로 넘기고, 끌어 놓는 영역의 문구는 `labels.fileUpload`로 넘긴다. 건수는 `locale`에 맞게 서식이 붙은 채("1,284") 들어오므로 함수는 자리만 정한다. 예: `` labels={{ partialTitle: (ok, failed) => `${ok}건을 가져왔어요. ${failed}건은 가져오지 못했어요`, submit: "파일 가져오기" }} ``. `importDialogLabels`가 영어 기본값을 내보낸다. 스토리에 한국어 전체 묶음이 있다.

## 간격

- DialogContent의 안쪽 여백과 푸터는 Dialog와 같다. 결과의 버튼 셋이 한 줄에 들어가지 않으면 푸터가 줄을 바꾼다. 본문은 설명 아래 `spacing.md`에 놓이고, 단계와 안내 사이는 `spacing.lg`.
- 단계 안에서 제목, 도움말, 버튼이나 끌어 놓는 영역 사이는 `spacing.xs`.
- 올리는 중인 행은 세로 `spacing.xs`, 가로 `spacing.sm` 안쪽 여백, `radius.md`, `color.line.default` 테두리로 FileUpload의 파일 행과 같은 상자다.

```pottery-rules
{
  "ImportDialog": { "gap": "spacing.lg" }
}
```
