# AI 라벨 데모 실행과 후속 작업

현재 폼·테이블·카드·채팅에서 생성, 수정, 원본 복원, 재생성, 새 제안 검토를 체험할 수 있다. 다음 작업은 네 화면에서 반복되는 조작과 표현을 독립적으로 재사용할 수 있게 만드는 것이다. 아래 P0~P2는 아직 구현하지 않은 제안이다.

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
| 기본 컴포넌트 | [AILabel](../../design-system/components/ai-label/ai-label.tsx)이 생성 중·생성·도움·수정의 한영 문구와 색상, 간격, 아이콘 슬롯을 제공한다. 어떤 값에 어떤 상태를 붙일지는 사용처가 결정한다. |
| 선택 기능 `explanation` | [AIExplanation](../../design-system/components/ai-label/ai-label-explanation.tsx)이 팝오버와 트리거를 제공한다. 제목, 참고 자료와 내용은 사용처가 전달한다. |
| 선택 기능 `revision` | [useAIRevision](../../design-system/components/ai-label/ai-label-revision.ts)이 편집값·원본·후보를 분리하고 복원, 적용, 거절, 요청 무효화를 처리한다. 실제 네트워크 중단은 호출 측에서 처리한다. |
| 화면 조합 | [데모 화면](../../tests/consumer/src/ai-label-demo.tsx)이 Lucide 아이콘과 버튼, 팝오버 내용, 제안 비교, 변경 기록을 연결한다. [데모 CSS](../../tests/consumer/src/styles/ai-label-demo.css)가 회전과 커서, 배치, 비교 영역을 꾸민다. |
| 데모 전용 동작 | [useWorkshopDraft](../../tests/consumer/src/pages/use-workshop-draft.ts)가 [예시 문구](../../tests/consumer/src/pages/studio-data.ts), 타이머, 최초 초안 자동 반영, 항목별 초기화와 자동 재생을 관리한다. |

## 푸시 시점의 검사 결과와 먼저 볼 문제

- `pnpm build`와 `pnpm typecheck`가 통과했다. AI 라벨 단위 테스트 3건, 스킬 검사 19건, 네 가지 데모의 수동 조작과 자동 재생을 확인했다.
- `pnpm test:changed`에서 3,826건 중 3,825건이 통과했다. 대시보드의 체크포인트 무효화 테스트 한 건이 5초를 초과했고, `pnpm exec vitest run --project packages packages/dashboard/server/verify-plan.test.ts`로 해당 파일만 다시 실행하니 15건 모두 통과했다. 제한 시간은 변경하지 않았다.
- **미해결** — `pnpm lint`에서 `react-hooks/set-state-in-effect` 오류 3건이 발생했다. [CopyButton](../../design-system/components/copy-button/copy-button.tsx)의 복사 대상 변경, [PageJump](../../design-system/components/pagination/pagination-controls.tsx)의 페이지 및 총 페이지 수 변경, [useBatchActions](../../design-system/components/toolbar/toolbar-batch.ts)의 작업 범위 변경 시 효과 안에서 상태를 초기화한다. 수정할 때 이전 비동기 응답이 새 대상에 반영되지 않는지, 페이지 전환 시 미확정 입력이 사라지는지 확인한다. 저장소의 ESLint 설정은 소비자 데모를 검사 범위에서 제외한다.

```sh
pnpm lint
pnpm exec vitest run copy-button.test.tsx pagination-controls.test.tsx toolbar-batch.test.tsx
```

## 이어서 개발할 순서

### P0 · 반복되는 조작 분리

- 먼저 [명세](../../design-system/components/ai-label/spec.md), [계약](../../design-system/components/ai-label/registry-item.json), [테스트](../../design-system/components/ai-label/ai-label.test.tsx)를 확인한다. 데모의 `Origin`과 `Content`에서 반복되는 코드를 찾는다.
- 상태별 아이콘과 크기, 강조, 움직임을 선택할 수 있게 한다. 텍스트만 쓰거나 자체 아이콘을 전달하는 기존 사용법을 유지한다. 동작 줄이기 환경에서는 회전 없이도 상태를 읽을 수 있어야 한다.
- `AIRevisionActions`와 `AIProposal`을 선택 기능 후보로 검토한다. 수정·복원·재생성·중지·적용·거절을 필요한 만큼 조합하고, 버튼 배치와 승인 정책은 사용처에서 결정한다. 기존 훅을 활용해 상태 저장소가 중복되지 않게 한다.
- 폼과 테이블에서 먼저 교체해 본다. 라벨만 설치한 경우 제안 UI나 아이콘 모듈을 불러오지 않는지 확인한다. 생성 도중 편집한 값은 명시적으로 제안을 적용하기 전까지 보존한다.

### P1 · 설명과 스트리밍

출처와 안내를 위한 선택적 구성, 실제 부분 응답을 표시하는 방법, 이력 표시를 검토한다. 기존 Message, Timeline, Button 등으로 충분하면 조합 예시를 우선한다. 예시 타이머와 자동 재생은 데모에 유지한다. 이력 저장과 복원 권한은 제품이 관리한다.

### P2 · 사용처와 문서 반영

카드와 채팅에서도 선택 기능을 조합한다. 공개 API가 확정되면 계약의 지원 기능·검증 케이스·구성 예시, 영문 명세, [스킬 참고 문서](../../skills/pottery-build/references/interaction.md), [대시보드](../dashboard.md)의 한영 표시와 설치 미리보기를 함께 맞춘다. 네 화면의 배치와 스타일은 선택 가능한 예시로 유지한다.

## 변경 후 확인

```sh
pnpm exec vitest run design-system/components/ai-label/ai-label.test.tsx
pnpm --dir tests/consumer typecheck
```

변경된 동작을 해당 화면에서 확인하고, 커밋 전에는 `pnpm test:changed`를 실행한다. 패키지나 스킬까지 바꾸면 [저장소 작업 지침](../../AGENTS.md)의 해당 항목을 따른다. 이전 작업의 맥락은 [Carbon 비교 후 적용 내역](carbon-controls.ko.md)과 [컴포넌트 조합 개선](independent-controls.ko.md)에 정리되어 있다.
