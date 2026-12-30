# AI 라벨 데모 실행과 후속 작업

현재 폼·테이블·카드·채팅에서 생성, 수정, 원본 복원, 재생성, 새 제안 검토를 체험할 수 있다. P0~P2의 공통 조작, 부분 응답 표시와 네 화면 적용을 마쳤다. 선택 기능은 독립적으로 설치할 수 있다.

## 다른 컴퓨터에서 시작하기

Node.js 22.18 이상과 pnpm 12를 사용한다. 처음 받는 경우 `git clone https://github.com/Aitopeople/Pottery.git` 후 `cd Pottery`로 이동한다. 기존 작업 폴더에서는 `git status`로 로컬 작업을 확인하고, 변경 사항이 있다면 먼저 보존한다.

```sh
git switch main
git pull --ff-only origin main
pnpm install --frozen-lockfile
pnpm build
pnpm --dir tests/consumer dev --host 127.0.0.1 --port 4174 --strictPort
```

[폼](http://127.0.0.1:4174/ai-label.html#form) · [테이블](http://127.0.0.1:4174/ai-label.html#table) · [카드](http://127.0.0.1:4174/ai-label.html#card) · [채팅](http://127.0.0.1:4174/ai-label.html#chat)

데모 진입점은 `/ai-label.html`이다. 4174 포트를 사용 중이면 명령과 주소의 포트를 함께 바꾼다. `tests/consumer/src/components/ui`는 Git에서 제외된 설치본으로, `pnpm build`가 레지스트리와 설치본을 생성한다. 공유 기능을 수정할 때는 [원본 폴더](../../design-system/components/ai-label)를 편집한 뒤 다시 빌드한다. 데모 파일만 바꿀 때는 Vite가 바로 반영한다.

## 1분 안에 동작 확인하기

1. **폼**에서 **흐름 재생**을 누르면 약 15초 동안 예시가 진행된다. **직접 해보기**로 돌아오면 기존 편집값이 유지된다. 수동으로 처음부터 시작하려면 **초기화 → AI로 생성**을 누른다.
2. **테이블**에서 두 번째 행의 AI 라벨을 눌러 참고 자료를 확인한다. 행을 선택해 요약을 수정하고 다른 행으로 이동해 값이 서로 섞이지 않는지 본다.
3. **카드**에서 하나를 선택해 문구를 수정한다. 해당 카드만 ‘AI 초안 수정됨’으로 바뀐다. **원본 복원**은 마지막으로 적용한 AI 문구로 돌아간다.
4. **채팅**에서 문의를 선택하고 **다시 생성**을 누른다. 생성 도중 중지하거나 수정해 본다. 새 제안을 버리면 기존 편집값이 남고, 적용하면 그 문구가 다음 복원 기준이 된다.

예시 응답은 로컬 문자열을 순서대로 표시한다. 실제 AI 호출, 메시지 전송, 서버 저장은 없다. 새로고침하면 초기화된다. 변경 기록은 최근 동작 안내용이며 이전 버전을 저장하지 않는다.

## 현재 제공 범위

| 구분 | 동작과 편집 위치 |
| --- | --- |
| 기본 컴포넌트 | [AILabel](../../design-system/components/ai-label/ai-label.tsx)이 생성 중·생성·도움·수정의 한영 문구와 색상, 간격, 크기, 강조, 상태별 아이콘과 선택적 회전을 제공한다. 어떤 값에 어떤 상태를 붙일지는 사용처가 결정한다. |
| 선택 기능 `explanation` | [AIExplanation](../../design-system/components/ai-label/ai-label-explanation.tsx)이 팝오버와 트리거를 제공한다. 제목, 설명, 참고 자료와 안내 문구은 사용처가 전달한다. |
| 선택 기능 `revision` | [useAIRevision](../../design-system/components/ai-label/ai-label-revision.ts)이 편집값·원본·부분 응답·후보를 분리하고 복원, 적용, 거절, 요청 무효화를 처리한다. 실제 네트워크 중단은 호출 측에서 처리한다. |
| 선택 기능 `icons` | [aiLabelIcons](../../design-system/components/ai-label/ai-label-icons.tsx)가 상태별 Lucide 아이콘을 제공한다. 직접 지정한 `icon`이 우선한다. |
| 선택 기능 `actions` | [AIRevisionActions](../../design-system/components/ai-label/ai-label-actions.tsx)에 필요한 버튼과 콜백을 순서대로 전달한다. |
| 선택 기능 `proposal` | [AIProposal](../../design-system/components/ai-label/ai-label-proposal.tsx)은 생성 중인 내용과 완성된 제안을 구분한다. 적용과 거절 버튼은 완성된 제안에만 표시한다. |
| 화면 조합 | [데모 화면](../../tests/consumer/src/ai-label-demo.tsx)이 Lucide 아이콘과 버튼, 팝오버 내용, 제안 비교, 변경 기록을 연결한다. [데모 CSS](../../tests/consumer/src/styles/ai-label-demo.css)가 회전과 커서, 배치, 비교 영역을 꾸민다. |
| 데모 전용 동작 | [useWorkshopDraft](../../tests/consumer/src/pages/use-workshop-draft.ts)가 [예시 문구](../../tests/consumer/src/pages/studio-data.ts), 타이머, 최초 초안 자동 반영, 항목별 초기화와 자동 재생을 관리한다. |

## 설치와 동작 확인

기본 설치에는 아이콘과 제안 UI가 포함되지 않는다. 소비자 폴더에서 아래 명령으로 필요한 파일을 먼저 확인한다.

```sh
pnpm exec pottery add ai-label --dry-run --json
pnpm exec pottery add ai-label --with revision,actions,proposal --dry-run --json
pnpm exec pottery add ai-label --with only:revision --dry-run --json
```

- **P0** · 상태별 아이콘과 버튼을 조합한다. 기존 텍스트와 사용자 아이콘도 쓸 수 있다. 동작 줄이기 환경에서 회전 없이 생성 상태가 보이는지 확인한다.
- **P1** · 요청마다 `start()`로 받은 티켓에 `preview(누적값)`을 호출하고 마지막 값만 `resolve(완성값)`로 전달한다. 취소하거나 교체한 요청의 부분 응답은 무시한다. 네트워크 중단과 이력 저장, 복원 권한은 사용처가 관리한다.
- **P2** · 네 데모가 같은 조작을 사용한다. 처음 생성할 때도 도중에 편집하면 명시적으로 적용하기 전까지 편집값이 남는다. [명세](../../design-system/components/ai-label/spec.md), [계약](../../design-system/components/ai-label/registry-item.json), [구성 예시](../../design-system/components/ai-label/ai-label.stories.tsx), [스킬 참고 문서](../../skills/pottery-build/references/interaction.md), [대시보드](../dashboard.md)를 함께 확인한다.

이전 인수인계에서 기록한 CopyButton, PageJump, useBatchActions의 효과 내부 상태 초기화 오류를 수정했다. 대상 전환, 늦은 비동기 응답과 미확정 입력을 회귀 테스트로 확인한다. 대시보드 체크포인트 검사의 제한 시간은 그대로 유지한다.

## 실제 사용 흐름을 검증하는 소비자 스토리

폼을 초기화하고 직접 입력한 뒤 **다시 생성**에서 Enter를 누른다. 완료 후 Tab으로 적용과 버리기를 차례로 확인한다. 생성 중 입력란으로 이동했다면 편집과 초점을 그대로 유지한다. 테이블·카드·채팅에서는 생성 중 대상을 바꾼 뒤 처음 항목으로 돌아와 그 항목의 제안만 검토한다.

아래 예시는 테스트 앱에서만 동작한다. 서버 응답, 저장 권한, 검색 지연과 파일 전송을 로컬에서 재현한다.

| 스토리 | 확인할 동작 |
| --- | --- |
| [Workshop records](../../tests/consumer/src/pages/workshop-records.stories.tsx) | 셀·열·행·표의 출처를 열어도 정렬과 선택이 유지된다. `BatchPages`에서 A와 B를 저장하고 다음 페이지의 C를 선택한 뒤 응답을 받으면 B와 C만 남는다. `InlineSave`에서 저장 후 응답 종류를 선택한다. 충돌한 초안은 취소한 뒤 최신 값을 다시 확인한다. |
| [Workshop forms](../../tests/consumer/src/pages/workshop-forms.stories.tsx) | `RegistrationForm`에 Studio를 입력해 오류를 확인한다. 분량 경고만 있으면 저장할 수 있다. `RemoteSearch`에서 retry로 실패를 재현하고 검색과 선택을 구분한다. `Uploads`에 두 파일을 함께 추가하고 실패한 파일만 재시도한다. `CopyPage`에서 Enter로 페이지를 확정하고 링크를 복사한다. |
| [Workshop review](../../tests/consumer/src/pages/workshop-review.stories.tsx) | `StreamRecovery`에서 생성 중단 후 재생성을 시작하고 늦은 응답을 보낸다. `LocalTheme`에서 설명을 연 채 방향과 테마를 바꿔 확인한다. |

[브라우저 회귀 검사](../../packages/dashboard/server/workshop.slow.test.ts)는 Chromium 설치가 필요하다. 한글 조합 이벤트와 클립보드 거부는 모의 입력을 사용한다. 실제 입력기와 화면 읽기 프로그램의 낭독은 별도로 확인한다.

## 변경 후 확인

```sh
pnpm lint
pnpm exec vitest run copy-button.test.tsx pagination-controls.test.tsx toolbar-batch.test.tsx design-system/components/ai-label/ai-label.test.tsx
pnpm exec vitest run --project packages packages/dashboard/server/verify-plan.test.ts
pnpm --dir tests/consumer typecheck
pnpm exec vitest run --project slow packages/dashboard/server/workshop.slow.test.ts
```

변경된 동작을 해당 화면에서 확인하고, 커밋 전에는 `pnpm test:changed`를 실행한다. 패키지나 스킬까지 바꾸면 [저장소 작업 지침](../../AGENTS.md)의 해당 항목을 따른다. 이전 작업의 맥락은 [Carbon 비교 후 적용 내역](carbon-controls.ko.md)과 [컴포넌트 조합 개선](independent-controls.ko.md)에 정리되어 있다.
