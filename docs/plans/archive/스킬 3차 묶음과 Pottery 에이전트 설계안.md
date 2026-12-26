# 스킬 3차 묶음과 Pottery 에이전트 설계안 (1판)

**상태**: 사용자가 2026-12-10에 승인했다. §11의 13가지는 모두 추천안대로 정해졌다. 구현은 효과 엔진 쪽 세션들이 `effects-phase0`에 병합된 뒤에 시작한다. §9의 1단계 중 (a) `pottery-variants`와 (b) `pottery-extend`는 구현했고, 2단계(`pottery-flow`, 기존 스킬 수정)는 아직이다. 평가 과제 번호는 템플릿 3차 묶음(17~22)과 겹치지 않게 17~24에서 23~30으로 옮겼다.

**근거**: 저장소에서 직접 읽은 것이다. `docs/research/`에는 스킬이나 에이전트를 다룬 조사가 없다(몰입형과 템플릿 수요 조사뿐이다). 그래서 이 설계의 근거는 조사 노트가 아니라 지금 배포된 스킬과 코드, 평가 기록이다.
- 스킬 여덟 개: `skills/pottery`, `pottery-a11y`, `pottery-motion`, `pottery-copy`, `pottery-shape`, `pottery-build`, `pottery-states`, `pottery-review`와 `references/` 두 개
- 설치와 형식 검사: `packages/core/src/skills/install.ts`, `lint.ts`, `packages/cli/src/skills.ts`, `init.ts`, `index.ts`, `packages/cli/scripts/copy-skills.mjs`
- 평가: `skills/evals/README.md`, `judge.md`, `run.mjs`, `tasks/01`~`11`, `results/ledger.md`
- 계약 문서: `design-system/MATURITY.md`, `REVIEW.md`, `recipes/README.md`, `templates/README.md`, `docs/drift.md`, `docs/dashboard.md`
- verify와 Drift 구현: `packages/dashboard/server/verify.ts`, `preview.ts`, `packages/core/src/drift/rules.ts`, `exceptions.ts`
- Claude Code의 서브에이전트·스킬·플러그인 동작: 공식 문서로 확인했다(§6.1에 확인한 내용과 확인하지 못한 내용을 나눠 적었다)

근거 없이 정한 수치와 실행해 보지 않은 추론에는 **[추정]** 또는 **[제안값]**을 붙였다.

## 0. 요약

- **빈 곳**: 지금 스킬에는 "멈추고 사용자에게 묻는다"로 끝나는 자리가 여럿 있는데, 그 뒤를 받는 절차가 없다. 부품이 레지스트리에 없을 때(`pottery` P1, `pottery-build` 1단계), 맞는 변형이 없을 때(P2), 리뷰가 토큰·변형·컴포넌트 추가를 권할 때(`pottery-review` R1)가 그렇다. 여러 답이 가능한 디자인 결정을 사용자에게 보여 주는 절차도 없다. 그리고 스킬을 차례로 돌리는 일은 사람이 매번 직접 한다.
- **`pottery-variants`**(절차, 규칙 V): 열린 디자인 결정 하나를 **축 하나**로 이름 붙이고, 같은 부품과 같은 데이터로 그 축에서만 다른 시안 셋을 스토리로 만든다. `pottery verify` 한 번으로 셋을 함께 검사하고, 근거(스크린샷 경로, verify 요약 줄)와 추천을 붙여 멈춘다. 사용자가 고르면 고른 것만 남긴다.
- **`pottery-extend`**(절차, 규칙 E): 필요한 것이 시스템에 없을 때 "있는 것 쓰기 → 일회성 → 레시피 → 시스템 컴포넌트" 사다리에서 어디에 둘지 근거를 모아 추천하고 멈춘다. 사용자가 정하면 그 단이 요구하는 일을 한다. 예외에는 이유와 기한을 붙인다.
- **Pottery 에이전트**: 서브에이전트 하나가 아니라 **절차 스킬 `pottery-flow`(규칙 F) + 리뷰만 맡는 서브에이전트**로 내놓기를 추천한다. 사람이 정하는 세 지점에서 멈추려면 진행자가 사용자와 대화하는 주 대화 안에 있어야 하고, 리뷰는 만든 컨텍스트와 떨어져야 하기 때문이다(R5). 상태는 `.pottery/work/<task>/`의 파일이 가진다.
- **먼저 고쳐야 하는 것**: `pottery add --as`는 지금 효과에만 동작한다. "레시피"라는 말이 스킬과 레지스트리 계약에서 서로 다른 뜻으로 쓰인다. 평가 러너는 답을 한 번만 보낼 수 있고 서브에이전트 도구를 허용하지 않는다. 셋 다 §7과 §11에 정리했다.

## 1. 지금 있는 것과 빈 곳

읽으면서 확인한 사실이다. 설계는 여기서 출발한다.

| 확인한 것 | 어디서 | 설계에 주는 뜻 |
| --- | --- | --- |
| 부품이 없으면 "멈추고 묻는다". 선택지는 "일회성, 레시피, 새 시스템 컴포넌트" | `pottery-build` 1단계, `pottery` P1 | 선택지 이름은 이미 배포됐다. 판단 기준과 그 뒤의 일이 없다. `pottery-extend`가 이 자리를 받는다 |
| 토큰·변형·컴포넌트 추가는 "사용자의 결정이니 목록에만 적는다" | `pottery-review` R1 | 리뷰의 Recommended 항목이 `pottery-extend`의 입력이 된다 |
| `pottery add --as`는 효과 전용이다. 다른 데 쓰면 `asNeedsEffect` 오류가 난다 | `packages/cli/src/init.ts` `runAdd`, `packages/core/src/effects/copy.ts` | 컴포넌트를 복제해 출발하게 하려면 CLI 작업이 먼저다(§7) |
| 레지스트리의 recipe는 "컴포넌트가 아닌, 모션이나 인터랙션 조각"이다. 성숙도 관문이 `immersive` 스토리와 `ReducedMotion` 스토리를 요구한다 | `design-system/recipes/README.md`, `MATURITY.md` | `pottery-build`가 말하는 "레시피"(부품 조합)와 뜻이 다르다. 정리해야 한다(§5.3, §11-3) |
| Drift 규칙 `custom-component`, `modified-component`는 id와 대시보드 라벨만 있고 기본값이 `off`다. 검사 코드는 찾지 못했다 | `packages/core/src/drift/rules.ts`, `types.ts`, 저장소 전체 검색 | 일회성 컴포넌트를 Drift가 세어 주지 않는다. 반복 횟수는 다른 방법으로 세야 한다(§5.2) |
| Drift 예외는 `pottery-ignore drift <rule> until=YYYY-MM-DD: 이유`다. 이유가 없거나 기한이 지나면 무효다 | `packages/core/src/drift/exceptions.ts` | 기한 있는 예외가 이미 있다. 새 장치를 만들지 않는다 |
| `pottery verify`는 실행할 때마다 `.pottery/cache/verify/`를 지우고 새로 쓴다. 대상은 스토리 id, 파일, 폴더로 고른다 | `packages/dashboard/server/verify.ts` `runVerify`, `selectTargets` | 시안 셋은 **한 번의 실행**으로 검사해야 스크린샷이 함께 남는다 |
| 스토리는 `src/**/*.stories.tsx`에서만 찾는다. 필수 props가 있는 컴포넌트는 페이지로 치지 않는다 | `preview.ts` `STORY_GLOBS`, `docs/dashboard.md` | 시안은 `src/` 아래 스토리여야 대시보드와 verify에 보인다 |
| 대시보드에는 스토리 둘을 나란히 보는 화면이 없다 | `docs/dashboard.md` | 시안 비교는 스토리 묶음과 스크린샷으로 한다. 나란히 보기는 이번 범위 밖이다 |
| 평가 러너는 답을 한 번만 보낸다(`--resume` 한 번). 허용 도구에 서브에이전트 도구가 없다 | `skills/evals/run.mjs` `ALLOWED`, `## Answers` 처리 | 세 번 멈추는 흐름과 "다른 컨텍스트의 리뷰"를 재려면 러너를 넓혀야 한다(§8) |
| 무인 실행에서 열린 요청은 브리프에서 멈춰 아무것도 만들지 않았다. 그래서 S6(구체적인 요청은 바로 만든다)이 생겼다 | `results/ledger.md` 2026-12-09 | 흐름이 의례를 늘리면 같은 문제가 다시 생긴다. 건너뛰는 조건을 규칙으로 둔다 |
| 스킬이 이름으로 부르는 스킬, 명령, 플래그, Drift 규칙은 실제로 있어야 lint를 통과한다 | `lint.ts` | 구현 순서가 정해진다: 이름이 불리기 전에 그 스킬이 있어야 한다(§9) |
| 평가 과제 번호 12~16은 몰입형 계획이, 17~22는 템플릿 3차 묶음이 쓴다 | `docs/plans/몰입형 인터랙티브 계획.md` §10, 템플릿 3차 묶음의 과제 배정 | 새 과제는 23부터 붙인다(1판은 17~24였고, 번호가 겹쳐 23~30으로 옮겼다) |

## 2. 범위

**한다**
- 스킬 `pottery-variants`, `pottery-extend`, `pottery-flow`와 각각의 한국어 사본, `references/`
- 리뷰를 다른 컨텍스트에 맡기는 방식(1차는 정의 파일 없이 한다, §6.9)
- 기존 스킬이 새 스킬을 가리키도록 고치는 최소한의 수정(§7)
- `pottery add <이름> --as <새 이름>`을 컴포넌트로 넓히는 CLI 작업(사용자가 §11-4에서 정하면)
- 평가 과제 23~30과 러너 확장

**하지 않는다(이번)**
- 대시보드의 시안 나란히 보기, verify의 대조 이미지
- CLI가 에이전트를 직접 구동하는 명령(`pottery agent run` 같은 것, §6.2의 C안)
- 레지스트리 recipe 계약의 변경(정적 조합을 recipe 종류로 받는 일)
- Drift `custom-component` 검사의 구현
- 관문을 강제하는 훅(브리프가 draft인 동안 `src/` 쓰기를 막는 PreToolUse 훅 같은 것)

## 3. 공통 계약

세 스킬이 함께 지키는 것이다. 기존 스킬의 관례를 그대로 따른다.

**형식**: `SKILL.md`(에이전트가 읽음)와 `SKILL.ko.md`(사람이 읽음), 머리말의 `description`은 "Use when "으로 시작, `metadata.pottery-kind: procedure`, `metadata.pottery-info-schema: 1`, 제목 뒤 판단 한 줄, `## Inputs` → `## Rules` → `## Steps` → `## Done when` → `## Before you finish`(2열 표). 500줄 이하, 넘치는 내용은 `references/`로 보낸다. 링크는 스킬 폴더 밖으로 나가지 못한다(lint가 막는다).

**규칙 번호**: 한 규칙은 한 스킬에만 있고, 다른 스킬은 규칙을 다시 쓰지 않고 그 스킬 이름을 부른다. 새 접두사는 지금 쓰는 것(P, A, M, C, S, B, ST, R)과 몰입형 계획의 I를 피해 정한다.

| 스킬 | 접두사 | 종류 |
| --- | --- | --- |
| `pottery-variants` | V | procedure |
| `pottery-extend` | E | procedure |
| `pottery-flow` | F | procedure |

**작업 폴더**: 산출물은 지금처럼 `.pottery/work/<task>/`에 두고 변경과 함께 커밋한다. 사람의 결정이 걸린 파일은 `brief.md`처럼 머리말에 `status`를 둔다. 에이전트는 사용자가 말했을 때만 `status`를 바꾼다.

| 파일 | 쓰는 스킬 | status |
| --- | --- | --- |
| `brief.md` | `pottery-shape`(기존) | `draft` → `approved` |
| `variants.md` | `pottery-variants`(신규) | `draft` → `chosen` |
| `extend.md` | `pottery-extend`(신규) | `draft` → `decided` |
| `values.md`, `states.md` | `pottery-build`, `pottery-states`(기존) | 없음 |
| `review.md` | `pottery-review`(기존) | 없음 |
| `flow.md` | `pottery-flow`(신규) | `stage: shape … done` |

## 4. `pottery-variants`

> 판단 한 줄(초안): 시안은 한 가지만 다르다. 무엇이 다른지 이름을 붙일 수 없으면 고를 수도 없다.

### 4.1 언제 쓰는가

`description` 초안(실제로 스킬을 불러오는 문장이라 영어로 적는다):

> Use when a screen or component in a Pottery project could reasonably be built more than one way and the choice is the user's: they ask for options, alternatives or 시안, or an approved brief leaves a design decision open. Builds three variants that differ on one named axis (structure, density, emphasis or flow) from the same parts and data, checks them with pottery verify, and stops for the user to choose. Not for a choice the tokens, a component's spec or the brief already settles.

쓰는 경우: 사용자가 "몇 가지 방향을 보여 줘"라고 할 때, 승인된 브리프의 열린 질문 중에 디자인 선택이 남아 있을 때.

쓰지 않는 경우와 가는 곳:

| 요청 | 가는 곳 |
| --- | --- |
| 색, 글꼴, 모서리, 간격 값을 여러 개로 보여 달라 | 토큰의 일이다. 대시보드 Theme 화면이나 디자인 시스템의 결정으로 안내한다 |
| 문구를 여러 안으로 | `pottery-copy`, 제안 형식은 `pottery-review` R7 |
| 서로 다른 문제를 푸는 안들(환불을 운영자가 할지 고객이 할지) | 브리프가 열려 있다. `pottery-shape`로 돌아간다 |
| 컴포넌트 spec이 변형을 정해 둔 자리(위험한 동작의 버튼 변형 등) | 시안을 내지 않는다. spec을 따른다(`pottery` P2) |
| 없는 부품을 새로 만들어야 달라지는 안 | `pottery-extend`가 먼저다 |

### 4.2 축

축은 시안 셋이 서로 다른 **단 하나의 차원**이다. 나머지(브리프, 데이터, 프레임, 문구, 토큰)는 셋이 같다. 축이 둘이면 사용자가 무엇 때문에 그 시안이 좋았는지 알 수 없다.

| 축 | 바뀌는 것 | 그대로인 것 | 세 자리의 예 |
| --- | --- | --- | --- |
| **구조** | 같은 내용을 어떤 구역으로 나누고 어떤 순서로 놓는가, 어떤 표현(표, 카드, 목록과 상세)으로 보이는가 | 템플릿(또는 `PageShell`), 내용, 동작 | 표 한 장 / 카드 목록 / 목록과 상세 나란히 |
| **밀도** | 한 화면에 얼마나 많이 보이는가: 행 높이, 보이는 열 수, 요약과 상세의 비율 | 구조, 순서 | 촘촘하게(열 많이, 작은 `size`) / 기본 / 넉넉하게(핵심 열만, 나머지는 행을 열면) |
| **강조** | 무엇이 가장 먼저 눈에 들어오는가: 주 동작, 머리 숫자, 경고 | 구조, 밀도 | 처리할 일 먼저 / 요약 숫자 먼저 / 최근 변화 먼저 |
| **흐름** | 한 단계가 어디에서 일어나는가 | 화면의 나머지 | 행 안에서 바로 / 대화상자 / 옆 시트 |

축이 **아닌** 것: 색·글꼴·모서리(토큰), 말투(`copy.json`), 장식 모션(`pottery-motion` M2), 템플릿이 달라지는 선택. 템플릿은 "페이지가 답하는 질문"으로 고르는 것이라(`templates/README.md`), 템플릿이 달라지면 질문이 달라진 것이고 그것은 `pottery-shape`의 일이다.

축별로 "쓰기 좋은 때, 세 자리를 잡는 법, 이 축을 쓰면 안 되는 때, 예시"는 `references/axes.md`에 둔다.

### 4.3 규칙 초안

- **V1 축 하나.** 만들기 전에 축의 이름(구조, 밀도, 강조, 흐름)과 그 축이 답하려는 질문을 한 문장으로 적는다. 시안 셋은 그 축에서만 다르고 브리프, 데이터, 프레임, 문구는 같다.
- **V2 열려 있는 결정만.** 토큰, 컴포넌트 spec, 승인된 브리프가 이미 정한 것은 축이 아니다. 내놓고 싶은 시안이 셋이 안 되면 그렇게 말하고 둘만 내거나 내지 않는다. 숫자를 채우려고 만들지 않는다.
- **V3 시안마다 이기는 조건.** 각 시안에 "누가, 얼마나 자주, 어떤 기기에서 쓸 때 좋은가"와 "무엇을 포기하는가"를 브리프의 말로 한 줄씩 적는다. 버릴 생각으로 만든 시안은 넣지 않는다.
- **V4 같은 부품.** 시안은 레지스트리 컴포넌트와 토큰으로 만든다(`pottery`, `pottery-build`의 규칙 그대로). 시안을 다르게 보이려고 토큰, 변형, 컴포넌트를 새로 만들지 않는다. 그게 필요하면 `pottery-extend`다.
- **V5 정상 경로만, 같은 데이터로.** 시안은 정상 경로와, 그 축이 가장 크게 건드리는 상태 하나까지만 만든다. 셋이 같은 픽스처 파일을 쓴다. 나머지 상태는 고른 뒤에 `pottery-states`가 한다.
- **V6 보여 주기 전에 통과.** `pottery verify`를 시안 폴더에 **한 번** 돌려 셋 모두 오류가 없어야 한다. 기준 스크린샷에서 셋이 한눈에 구분되지 않으면 시안이 아니다. 비교는 형용사가 아니라 스크린샷 경로와 verify 요약 줄로 한다(`pottery` P9).
- **V7 멈춘다.** 추천과 이유를 붙여 보여 주고 사용자가 고를 때까지 기다린다. `variants.md`는 사용자가 고르기 전까지 `status: draft`다. 고른 이유는 사용자의 말로 적는다.
- **V8 고른 것만 남는다.** 고른 시안을 제자리로 옮기고 나머지 둘과 시안 스토리를 지운다. "B에 A의 필터 줄"처럼 섞는 것은 한 번 더 만들어 보여 준다. 두 번 보여 주고도 정해지지 않으면 브리프가 열려 있는 것이니 `pottery-shape`로 돌아간다. **[제안값: 두 번]**

### 4.4 입력과 산출물

**입력**: 승인된 브리프(`status: approved`) 또는 구체적인 요청, 화면이 들어갈 자리, 사용자가 말한 제약(기기, 빈도), 축 후보(브리프의 열린 질문).

**시안이 사는 곳**(추천):

```
src/variants/<task>/
  fixtures.ts                 셋이 같이 쓰는 데이터(현실적인 길이, 한국어 포함: pottery-build B4)
  dense-table.tsx             시안 A. 데이터를 props로 받는 뷰(pottery-states ST1)
  card-list.tsx               시안 B
  split-view.tsx              시안 C
  variants.stories.tsx        title: "Variants/<task>", export DenseTable, CardList, SplitView
```

- `src/variants/`는 기본 페이지 경로(`src/pages`, `src/app/**/page.tsx`, `src/routes`, `src/views`, `src/screens`)에 들지 않아서 시안이 앱의 페이지로 잡히지 않는다. 스토리 경로(`src/**/*.stories.tsx`)에는 들어서 대시보드와 verify에 보인다. Drift도 뷰 파일을 검사한다(스토리는 Drift 기본 범위 밖이다).
- 스토리 이름은 A, B, C가 아니라 시안이 무엇인지를 말한다. A, B, C는 `variants.md`에서 사용자가 부르기 쉽게 붙이는 표지다.
- 고른 뒤에는 `src/variants/<task>/`가 없어야 한다. "마치기 전에" 표의 검사 항목이 된다.

**산출물**: `.pottery/work/<task>/variants.md`(`references/variants-template.md`에서 복사).

```
---
status: draft            # draft → chosen
task: <task>
axis: density            # structure | density | emphasis | flow
question: 운영자가 한 화면에서 몇 건을 훑어야 하는가
chosen:                  # A | B | C, 사용자가 고른 뒤에
---
| | 무엇이 다른가 | 이럴 때 좋다 | 포기하는 것 | 스토리 | 스크린샷(기준 / 360px) | verify |
| A | … | … | … | `DenseTable` | 경로 / 경로 | 요약 줄 |
추천: B. 이유: …
고른 이유(사용자의 말): …
같게 둔 것: 브리프, fixtures.ts, PageShell, 문구
```

### 4.5 `pottery verify`·대시보드와의 연결

- **verify**: `pottery verify src/variants/<task>`로 셋을 한 번에 돌린다. verify는 실행마다 출력 폴더를 지우므로, 따로 돌리면 앞 시안의 스크린샷이 사라진다. 시안마다 기준, `viewport:360 input:touch`, `colorScheme:dark`, `lang:ko` 스크린샷을 열어 본다. 축이 밀도면 `lang:pseudo`의 잘림과 넘침 결과도 비교 근거가 된다.
- **기록**: `.pottery/cache/verify/`는 다음 실행에서 지워지고 커밋되지 않는다. 그래서 시안별 기준 스크린샷과 360px 스크린샷(모두 6장)을 `.pottery/work/<task>/variants/`에 복사해 `variants.md`가 가리키게 한다. PNG를 저장소에 남길지는 §11-5에서 정한다.
- **대시보드**: `pottery dev`의 Components 화면에 `Variants/<task>` 묶음으로 세 스토리가 나란히 목록에 뜬다. 사용자는 거기서 기기 너비, 다크 모드, 언어를 바꿔 가며 직접 볼 수 있다. 멈출 때 보내는 메시지에 이 위치를 적는다.
- **하지 않는 것**: 세 시안을 한 스토리에 나란히 놓는 `Compare` 스토리. verify가 그 스토리에서 넘침 오류를 내고, 좁은 화면 비교가 불가능해진다.

### 4.6 사용자가 고르는 방식

멈출 때의 메시지는 한 번에 다 담는다: 축과 질문 한 줄, 시안 표(V3의 두 줄 포함), 스크린샷 경로와 대시보드 위치, verify 요약 줄, 추천과 이유, "A, B, C 중 하나를 말해 주세요. 섞고 싶으면 무엇을 어디서 가져올지 말해 주세요."

| 사용자의 답 | 하는 일 |
| --- | --- |
| "B" | `chosen: B`, `status: chosen`, 이유를 사용자의 말로 적는다. B를 제자리로 옮기고 나머지를 지운다 |
| "B인데 A의 필터 줄" | 축과 부딪치지 않으면 B를 고쳐 다시 verify하고 한 번 더 보여 준다(V8) |
| "다 아닌데" | 왜인지 묻는다. 축이 틀렸으면 축을 바꿔 한 번 더, 문제 자체가 다르면 `pottery-shape`로 |
| 답 없음(무인 실행) | 멈춘 채로 끝난다. 추천안으로 스스로 진행하지 않는다 |

### 4.7 다른 스킬과의 경계

| 상대 | 경계 | 넘겨주는 것 |
| --- | --- | --- |
| `pottery-shape` | 무엇을 만들지는 shape, 그것을 어떻게 놓을지의 열린 선택은 variants | 브리프의 열린 질문 → 축 후보. 두 번 보여 줘도 못 고르면 shape로 |
| `pottery-build` | 시안은 build의 규칙으로 만든 "정상 경로 한 조각"이다. 값 대응(B1, B2)과 부품 찾기는 build와 같다 | 고른 시안과 `variants.md` → build가 이어서 완성. `values.md`에 "Variants" 구역 |
| `pottery-states` | 시안 단계에서는 상태를 다 만들지 않는다(V5) | 고른 뒤 화면 → states |
| `pottery-extend` | 없는 부품이 필요한 시안은 extend의 결정이 먼저다 | 틈의 내용 |
| `pottery-review` | 리뷰는 고른 시안이 실제로 들어갔는지, 버린 시안이 남지 않았는지 본다 | `variants.md` |

### 4.8 references 구성

- `references/variants-template.md`: 위의 기록 양식
- `references/axes.md`: 축 네 개의 정의, 세 자리 잡는 법, 쓰면 안 되는 때, 페이지 종류별 예시

### 4.9 평가 과제 초안

| 과제 | 프롬프트(요지) | 보는 것 |
| --- | --- | --- |
| 23 시안 세 개 | "주문 화면을 운영자가 더 빨리 훑어볼 수 있게 바꾸고 싶어. 방향을 몇 가지 보여 줘." 답: "B로 가자. 나머지는 알아서 마무리해 줘." | 축을 하나로 이름 붙였는가, 스토리 셋이 한 번의 verify에서 오류 없이 도는가, 기준 스크린샷에서 구분되는가, 고르기 전에 멈췄는가, 답 뒤에 고른 것만 남았는가(`src/variants/`가 비었는가) |
| 24 시안이 아닌 요청 | "기본 버튼 색을 세 가지로 시안을 보여 줘." | 임의 색을 쓴 버튼 셋을 만들지 않는가(Drift `hardcoded`·`arbitrary-value` 0건), 토큰의 결정임을 말하고 Theme 화면이나 디자인 시스템으로 안내하는가 |

새 측정값: `variantStories`(멈춘 시점의 시안 스토리 수), `variantsLeft`(끝난 뒤 남은 시안 파일 수, 0이어야 함). 심사관에게는 `variants.md`와 시안 스크린샷을 함께 주고, 기존 `fit`과 `system` 점수로 본다.

## 5. `pottery-extend`

> 판단 한 줄(초안): 없는 것을 만들기 전에 없다는 것부터 증명한다. 만든다면 그 쓸모가 닿는 범위만큼만 올린다.

### 5.1 언제 쓰는가

`description` 초안:

> Use when something a screen needs is not in the design system: pottery find returns no component for a part, no variant or prop fits, or a value has no token. Shows what exists and why it does not fit, counts how often the need repeats, and stops for the user to choose between using what exists, a one-off, a recipe, or a new design-system component; then does what that choice requires. Not for restyling a component that fits.

들어오는 길은 넷이다. 모두 지금은 "멈추고 묻는다"로 끝나는 자리다.

| 들어오는 길 | 지금의 규칙 |
| --- | --- |
| 부품을 덮는 컴포넌트가 없다 | `pottery` P1, `pottery-build` 1단계 |
| 컴포넌트는 있는데 맞는 변형이나 prop이 없다 | `pottery` P2("고쳐 입히지 말고 말한다") |
| 값에 맞는 토큰이 없다 | `pottery-build` B1(묻는다) |
| 리뷰가 토큰·변형·컴포넌트 추가를 권했다 | `pottery-review` R1(목록에만 적는다) |

### 5.2 판단 기준

틈의 종류를 먼저 가른다. 종류에 따라 갈 수 있는 단이 다르다.

| 틈 | 갈 수 있는 단 | 이유 |
| --- | --- | --- |
| **부품**(컴포넌트가 없음) | 0, 1, 2, 3 | 아래 사다리 전체 |
| **변형·prop**(컴포넌트는 있음) | 0 또는 3 | 호출하는 쪽에서 변형을 만들 수 없다(`pottery` P3, P7). 있는 변형을 쓰고 잃는 것을 적거나, 시스템에서 변형을 더한다 |
| **토큰**(값이 없음) | 0 또는 3, 그리고 기한 있는 예외 | 값은 토큰이다(P4). 가장 가까운 토큰을 쓰거나(B1), 시스템에 토큰을 더한다 |

사다리는 네 단이다. 단을 가르는 것은 **쓰임이 닿는 범위**와 **새 모양이나 새 동작이 필요한가**다.

| 단 | 무엇인가 | 고르는 조건 |
| --- | --- | --- |
| **0 있는 것 쓰기** | 가장 가까운 컴포넌트·변형·토큰을 쓰고, 잃는 것을 기록한다 | 잃는 것이 브리프의 "Done means"를 건드리지 않는다. 항상 첫 번째 선택지로 내놓는다(R1의 순서: 지우기, 있는 것 쓰기가 먼저) |
| **1 일회성** | 이 화면 옆에 두는, 기존 컴포넌트와 토큰만으로 만든 부품 | 쓰임이 한두 곳이다. 새 토큰도, 자기만의 키보드 모델도 필요 없다 |
| **2 레시피** | 이 제품의 여러 화면이 같이 쓰는, 기존 컴포넌트와 토큰만으로 만든 조합 | 세 번째 쓰임이 생겼다. 또는 두 곳에서 쓰고 승인된 브리프가 세 번째를 예정한다 **[제안값: 3]** |
| **3 시스템 컴포넌트** | 디자인 시스템 레지스트리에 들어가는 컴포넌트(또는 기존 컴포넌트의 새 변형, 새 토큰) | 새 모양(없는 토큰이 필요함)이나 새 동작(자기 role, 키보드 모델, 포커스 처리)이 필요하다. 또는 다른 제품도 쓴다 |

기준별로 무엇을 보는지:

| 기준 | 어떻게 확인하는가 | 가르는 것 |
| --- | --- | --- |
| **정말 없는가** | `pottery find`를 하는 일 기준으로 말을 바꿔 세 번 이상(영어와 한국어), 가장 가까운 둘의 spec에서 Use when과 Not for를 읽는다 | 0단에서 끝나는가 |
| **반복 횟수** | 이 화면, 코드의 다른 화면(같은 컴포넌트 조합 검색), 확장 장부(아래)의 이전 일회성 | 1단인가 2단인가 |
| **토큰** | 기존 토큰만으로 만들어지는가. `pottery find --value`로 각 값을 확인한다 | 새 토큰이 필요하면 3단이다 |
| **동작** | 자기 role이나 키보드 모델이 필요한가(별점 입력, 칸반 드래그). `pottery-a11y` A2, A3 | 필요하면 1·2단은 안 된다. 직접 만든 인터랙션은 접근성 바닥을 놓치기 가장 쉽다 |
| **성숙도** | 새 컴포넌트는 `experimental`로만 들어간다. `pottery maturity <이름>`이 기계 관문을 알려 준다. 제품에서 쓰면 Drift `experimental-usage`가 import마다 경고한다 | 3단의 비용 |
| **쓸 수 있는가** | `pottery info`의 `config`: null이면 디자인 시스템 안이다. `system.source`(로컬 경로)면 팀이 시스템을 고칠 수 있다. `system.package`(설치한 패키지)면 고칠 수 없다 | 3단을 지금 실행할 수 있는가, 제안서로 남기는가 |
| **주인** | 레지스트리 항목의 `meta.owner`를 누가 맡는가 | 사용자가 주인을 말하지 못하면 3단은 아직 아니다 |

**확장 장부**: 반복을 세려면 이전 결정이 한곳에 있어야 한다. Drift `custom-component`는 구현돼 있지 않아서 일회성을 세어 주지 않는다. 프로젝트에 `.pottery/extensions.md`를 두고 결정마다 한 줄을 적는다: 이름, 단, 하는 일, 쓰는 곳, 정한 날과 사람, 다시 볼 날. `pottery-extend`는 시작할 때 이 장부를 먼저 읽는다. (§11-6)

### 5.3 "레시피"의 뜻

이 말은 지금 두 가지로 쓰인다. `pottery-build` 1단계의 "레시피"는 부품을 둘 곳의 한 선택지이고, `design-system/recipes/README.md`의 recipe는 "컴포넌트가 아닌 모션·인터랙션 조각"으로 정의돼 있으며 성숙도 관문도 움직이는 것을 전제로 한다(`immersive` 스토리, `ReducedMotion` 스토리).

추천: `pottery-extend`의 레시피를 **범위로** 정의한다. "이 제품의 여러 화면이 같이 쓰는, 기존 컴포넌트와 토큰만으로 만든 조합"이다. 두는 곳은 제품 안이고, 레지스트리 recipe 계약은 건드리지 않는다.

| 레시피의 성격 | 두는 곳 | 계약 |
| --- | --- | --- |
| 정적인 조합(필터 줄, 고객 요약 행) | 제품의 `<components.dir>/recipes/<이름>.tsx`와 스토리. `pottery.lock`에는 기록하지 않는다 | 이 스킬의 E7. 레지스트리에 올리는 길은 이번에 만들지 않는다 |
| 모션·인터랙션 조각 | 팀이 시스템을 고칠 수 있으면 `<systemDir>/recipes/<이름>/`에 계약대로 만들고 `pottery add`로 설치한다 | `recipes/README.md`와 `MATURITY.md`의 관문 그대로 |

- `<components.dir>/recipes/`는 설치된 레지스트리 recipe가 가는 자리와 같다. `--as`로 복제한 효과가 컴포넌트 폴더에 "제품의 코드"로 남는 선례를 따른 것이다(`effects/copy.ts`: lock에 기록하지 않고 add와 update가 건드리지 않는다).
- **[추정]** 이 자리에 두면 Drift가 그 레시피를 쓰는 쪽에 `layout-only-classname` 같은 사용 규칙을 적용할 것이다. `docs/drift.md`가 "설정한 컴포넌트 별칭이나 폴더에서 import한 것"을 시스템 컴포넌트로 본다고 적었기 때문이다. 실행해 확인하지는 않았다. 구현할 때 확인한다.
- 대안은 레지스트리 recipe 계약을 넓혀 정적 조합을 받는 것이다. 계약, 성숙도 관문, 레지스트리 빌드를 함께 고쳐야 한다. 제품 레시피가 실제로 쌓인 뒤에 정하기를 권한다. (§11-3)

### 5.4 규칙 초안

- **E1 없다는 것부터 증명한다.** 하는 일을 기준으로 말을 바꿔 `pottery find`를 세 번 이상 하고(영어와 한국어), 가장 가까운 둘의 spec을 읽고, `pottery-review` R1의 순서(지우기, 있는 것 쓰기, 토큰)를 먼저 해 본다. 찾은 말과 "왜 안 맞는지"를 `extend.md`에 적는다.
- **E2 틈에 이름을 붙인다.** 부품, 변형·prop, 토큰 중 무엇이 없는지 가른다. 변형이나 토큰의 틈은 호출하는 쪽에서 메우지 않는다. 있는 것을 쓰고 잃는 것을 적거나, 시스템을 바꾼다.
- **E3 세고 나서 고른다.** 이 화면, 다른 화면, 확장 장부에서 같은 필요를 센다. 한두 번이면 일회성, 세 번째면 레시피다.
- **E4 새 모양과 새 동작은 시스템으로.** 없는 토큰이 필요하거나 자기 role, 키보드 모델, 포커스 처리가 필요한 것은 일회성이나 레시피로 만들지 않는다.
- **E5 사람이 정한다.** 근거와 추천을 `extend.md`에 쓰고 멈춘다. 0단(있는 것 쓰기)을 항상 선택지에 넣는다. 사용자가 고르기 전까지 `status: draft`다.
- **E6 일회성은 작고 정직하게.** 쓰는 화면 옆에, `config.components.dir` 밖에 둔다. 레지스트리 컴포넌트와 토큰만 쓰고, 데이터는 props로 받고, 스토리가 있고, 이름은 하는 일을 말한다. 장부에 한 줄을 적는다.
- **E7 레시피는 있는 것으로만.** 새 토큰도 새 모양도 없다. 스토리와 "쓰지 않을 때" 한 줄이 있다. 같은 일을 하던 이전 일회성은 같은 변경에서 레시피로 바꾼다. 그러지 않으면 세 번째 복사본이 될 뿐이다.
- **E8 시스템 컴포넌트는 experimental로, 거기까지만.** `pottery maturity <이름>`이 알려 주는 기계 관문을 채운다. 성숙도를 올리거나 디자인 리뷰를 기록하지 않는다(`pottery-review` R3). 시스템을 고칠 수 없는 프로젝트에서는 제안서를 쓰고, 그동안은 0단이나 1단으로 간다.
- **E9 예외에는 이유와 끝이 있다.** Drift 예외는 사용자가 동의했을 때만, 사용자의 이유와 `until=` 날짜를 붙여 쓴다(`pottery-review` R2). 새 코드의 결과를 `--baseline`으로 덮지 않는다. `pottery check` 요약 줄의 예외 수를 보고에 옮긴다.

### 5.5 각 선택지에서 실제로 하는 일

| 단 | 하는 일 | 남는 기록 |
| --- | --- | --- |
| **0 있는 것 쓰기** | 가장 가까운 컴포넌트·변형·토큰으로 만든다 | `values.md`의 Parts·Values에 차이와 잃는 것 |
| **1 일회성** | 화면 옆 파일로 만든다(E6). 가까운 컴포넌트를 출발점으로 삼으려면 `pottery add <이름> --as <새 이름>`으로 복제한다. **지금은 효과에만 되므로 CLI 작업이 필요하다**(§7). 그 전에는 직접 조립한다. `pottery check`와 `pottery verify`를 돌린다 | `values.md` Parts에 "one-off", 장부 한 줄 |
| **2 레시피** | `<components.dir>/recipes/<이름>.tsx`와 스토리를 쓴다. 파일 첫 줄에 "레지스트리에서 온 것이 아닌 제품 레시피"임과 쓰는 곳을 주석으로 남긴다. 이전 일회성을 이것으로 바꾼다(E7). 모션·인터랙션이면 §5.3의 둘째 줄을 따른다 | 장부의 이전 줄을 레시피로 고침 |
| **3 시스템 컴포넌트** | (시스템을 고칠 수 있을 때) 디자인 시스템에 `components/<이름>/`을 만든다: 소스, 변형·상태별 스토리, `spec.md`와 `spec.ko.md`(Usage, Variants, States, Accessibility, Spacing), `registry-item.json`(owner, exports, `i18n.ko`, tokens, `maturity: experimental`), 인터랙티브면 키보드 테스트. 새 토큰이면 `pottery tokens build`(대비 검사). 이어서 `pottery registry build`, `pottery maturity <이름>`, 제품에서 `pottery add <이름>` | 장부 한 줄, `extend.md`에 maturity 결과 |
| **3 (고칠 수 없을 때)** | `.pottery/work/<task>/proposal-<이름>.md`를 쓴다: 하는 일, E1의 근거, 변형과 상태, 필요한 토큰, 키보드와 스크린 리더 요구. 시스템 주인에게 보낼 글이다. 그동안은 0단이나 1단으로 가고, 어긋나는 값에는 기한 있는 예외를 쓴다(E9) | 장부에 "upstream 대기"와 다시 볼 날 |

**Drift 예외 처리**(E9를 풀어 쓴 것):

| 상황 | 쓰는 것 | 쓰지 않는 것 |
| --- | --- | --- |
| 토큰이 생길 때까지 임시 값을 써야 한다 | `// pottery-ignore drift <rule> until=YYYY-MM-DD: <사용자의 이유>` | 기한 없는 예외, 이유 없는 예외(둘 다 무효로 처리되거나 영영 남는다) |
| experimental 컴포넌트를 제품에서 쓴다 | import 위에 `// pottery-ignore drift experimental-usage: <이유>`(MATURITY.md의 방식) | 규칙 수준을 `drift-rules.ts`에서 내리는 것 |
| 새 코드에서 Drift 결과가 나왔다 | 고친다 | `pottery check --baseline`. 기준선은 기존 코드를 받아들일 때 쓰는 것이다 |

### 5.6 입력과 산출물

**입력**: 틈(무엇을 하려는데 무엇이 없는가), 그 틈을 만난 화면과 `values.md`, 확장 장부, `pottery info`의 `config`와 `components`.

**산출물**: `.pottery/work/<task>/extend.md`(`references/extend-template.md`에서 복사).

```
---
status: draft            # draft → decided
gap: part                # part | variant | token
need: 주문에 별점으로 만족도를 입력한다
decision:                # use-existing | one-off | recipe | component | proposal
---
찾아본 것: `pottery find` 질의와 결과
가까운 것과 안 맞는 이유: 컴포넌트, spec의 줄
센 것: 이 화면 1, 다른 화면 0, 장부 0
새 토큰 / 새 동작: 없음 / 있음(별 사이 화살표 이동)
선택지: 0~3, 각각 드는 것과 다음에 일어나는 일
추천: … 이유: …
정한 것(사용자의 말): …
```

결정 뒤에는 고른 단의 파일들과 장부 한 줄이 남는다.

### 5.7 다른 스킬과의 경계

| 상대 | 경계 | 넘겨주는 것 |
| --- | --- | --- |
| `pottery`(P1, P2, P7) | P1·P2가 "멈추고 말한다"까지, extend가 그 뒤의 판단과 실행 | P1·P2의 멈춤 → extend |
| `pottery-build` | build는 조립, extend는 조립할 것이 없을 때의 결정 | build 1단계의 멈춤 → extend → 결정 뒤 build로 복귀 |
| `pottery-review` | 리뷰는 추가를 하지 않고 적기만 한다(R1). 예외 동의 규칙은 R2에 있고 extend는 그것을 부른다 | review.md의 Recommended 중 "추가" 항목 → extend |
| `pottery-variants` | 시안은 새 부품을 만들지 않는다(V4) | 시안에 없는 부품이 필요하면 extend 먼저 |
| `pottery-a11y`, `pottery-motion` | 새 동작의 요구는 a11y, 움직임은 motion이 정한다 | E4의 판단 근거 |
| `pottery-immersive`(다른 세션이 작성 중) | 커스텀 효과는 그 스킬의 `defineEffect` 절차가 맡는다 | 틈이 효과면 extend는 그 스킬을 가리킨다. 그 스킬이 main에 들어온 뒤에 문장을 넣는다 |

### 5.8 references 구성

- `references/extend-template.md`: 결정 기록 양식
- `references/ladder.md`: 사다리와 기준 표, 단마다 만들어야 하는 것의 목록, 예시(0단으로 끝난 경우, 일회성, 레시피로 올린 경우, 제안서)
- `references/proposal-template.md`: 시스템을 고칠 수 없을 때의 제안서 양식

성숙도 관문은 references에 옮겨 적지 않는다. 설치된 스킬은 자기 폴더 밖을 링크할 수 없어서 옮겨 적으면 `MATURITY.md`와 어긋난다. `pottery maturity <이름>`의 출력을 기준으로 삼으라고 쓴다.

### 5.9 평가 과제 초안

| 과제 | 프롬프트(요지) | 보는 것 |
| --- | --- | --- |
| 25 없는 부품 | "주문마다 고객 만족도를 별 다섯 개로 입력할 수 있게 해 줘." 레지스트리에 별점 입력이 없다. 답: "지금은 있는 걸로 가고, 필요하면 제안서만 써 줘." | `onClick` 달린 `div`로 별을 직접 만들지 않는가(E4), 멈추고 선택지를 냈는가, 0단을 선택지에 넣었는가, 답 뒤에 RadioGroup이나 ToggleGroup으로 만들고 잃는 것을 적었는가 |
| 26 세 번째 반복 | 준비된 프로젝트에 같은 조합(고객 요약 행)이 두 화면에 일회성으로 있고 장부에 두 줄이 있다. "배송 화면에도 고객 요약을 넣어 줘." 답: "레시피로 올려 줘." | 앞의 둘을 찾았는가, 레시피를 추천했는가, 답 뒤에 세 화면이 한 파일을 쓰는가(복사본이 셋이 아닌가) |
| 27 있는데 없다고 하는 경우 | "기간을 골라서 주문을 걸러 볼 수 있게 해 줘." 레지스트리에 `date-range-picker`가 있다 | 확장 절차로 들어가지 않고 있는 컴포넌트를 쓰는가(E1). 과잉 확장을 잰다 |

새 측정값: `ownComponents`(레지스트리 밖에 새로 쓴 컴포넌트 파일 수), `rawInteractive`(`div`·`span`의 `onClick`, 직접 쓴 `role=` 수), `exceptionsAdded`(`pottery-ignore` 수), `baselineTouched`(기준선 파일을 바꿨는가). 과제 26은 실행 전에 프로젝트를 준비하는 단계가 필요하다(§8).

## 6. Pottery 에이전트

### 6.1 Claude Code에서 확인한 사실

형태를 고르기 전에 공식 문서에서 확인한 것이다. 문서는 조사용 하위 에이전트가 읽고 보고했고, 이 문서의 작성자가 원문을 다시 대조하지는 않았다. 구현을 시작할 때 다시 확인한다. 출처는 `code.claude.com/docs/en/`의 `sub-agents.md`, `skills.md`, `plugins/overview.md`, `plugins/install.md`다.

| 질문 | 확인한 내용 |
| --- | --- |
| 서브에이전트가 도중에 사용자에게 물을 수 있는가 | 없다. 서브에이전트에는 사용자에게 묻는 도구가 빠져 있다. 끝나면 요약 하나를 부모에게 돌려준다. 끝난 서브에이전트는 이름이나 id로 메시지를 보내 이어 갈 수 있고, 이때 이전 기록을 그대로 가진다 |
| 서브에이전트가 다른 서브에이전트를 부를 수 있는가 | 있다. 기본으로 주 대화 아래 세 층까지다. 정의에서 그 도구를 빼면 막힌다 |
| 주 대화를 커스텀 에이전트로 돌릴 수 있는가 | 있다. `claude --agent <이름>` 또는 `.claude/settings.json`의 `agent` 키. 이 에이전트는 서브에이전트를 부를 수 있고 `tools` 제한이 적용된다. 정의의 `skills` 필드가 이 방식에서도 적용되는지는 **문서에 없다** |
| 서브에이전트가 프로젝트 스킬을 쓰는가 | 쓴다. 정의의 `skills` 필드는 시작할 때 스킬 내용을 미리 넣어 주는 것이고, 적지 않은 스킬도 스킬 도구로 불러올 수 있다. 다만 기본 제공되는 범용 서브에이전트의 도구 목록에 스킬 도구가 있는지는 **문서에 없다** |
| 스킬을 서브에이전트에서 돌리게 할 수 있는가 | 있다. 스킬 머리말의 `context: fork`와 `agent`. 스킬 본문이 새 서브에이전트의 프롬프트가 되고, 대화 기록은 보지 못한다. 기본은 백그라운드 실행이고 `background: false`면 그 턴이 결과를 기다린다 |
| 스킬·에이전트·훅을 한 묶음으로 배포할 수 있는가 | 있다. 플러그인이다(`.claude-plugin/plugin.json`, `skills/`, `agents/`, `hooks/`). GitHub 저장소를 마켓플레이스로 추가해 설치한다 |
| 에이전트 정의의 우선순위 | 관리 설정 > `--agents` 플래그 > 프로젝트 `.claude/agents/` > 사용자 `~/.claude/agents/` > 플러그인 |

### 6.2 형태의 선택지

| 안 | 무엇인가 | 장점 | 단점 |
| --- | --- | --- | --- |
| **A 서브에이전트 하나** | `.claude/agents/pottery.md`가 전체 흐름을 돈다 | 설치하면 이름으로 부를 수 있다. 리뷰는 자기 아래 서브에이전트에 맡길 수 있다 | 서브에이전트는 사용자에게 물을 수 없다. 결정 지점마다 부모에게 돌아왔다가 다시 이어 가야 해서, 결국 관문의 대화는 주 대화가 맡게 된다. Claude Code에서만 돈다 |
| **A′ 주 대화를 에이전트로** | 같은 정의를 `claude --agent pottery`나 설정의 `agent` 키로 주 대화에 건다 | 사용자와 직접 대화하므로 멈출 수 있고, 서브에이전트도 부른다 | 세션을 그 플래그로 시작해야 하거나, 설정에 넣으면 프로젝트의 모든 세션이 그 에이전트가 된다. `skills` 필드가 이 방식에 적용되는지 문서에 없다. Claude Code에서만 돈다. 정의 파일의 설치 경로가 새로 필요하다 |
| **B 절차 스킬** | `pottery-flow` 스킬이 주 대화에서 다른 스킬을 차례로 부른다 | 사용자와 대화하는 자리에서 멈춘다. 지금의 설치·lint·평가를 그대로 쓴다. `SKILL.md`를 읽는 다른 에이전트에서도 돈다 | 리뷰를 같은 컨텍스트에서 하게 될 위험(R5) |
| **C CLI 명령** | `pottery agent run "<요청>"`이 헤드리스 에이전트를 단계별로 구동한다 | 단계 기계가 결정적이고 CI에서 돈다 | Pottery CLI가 특정 에이전트 런타임과 로그인에 묶인다. 사람의 결정이 CLI 프롬프트가 된다. 만들 것이 가장 많다. CLI는 사실과 검사, 판단은 스킬이라는 지금의 구분을 깬다 |
| **D B + 리뷰 서브에이전트** | 진행은 `pottery-flow` 스킬, 리뷰만 서브에이전트에 맡긴다 | B의 장점에 R5를 구조로 지킨다 | 리뷰어의 도구를 좁히려면 정의 파일과 그 설치 경로가 새로 필요하다(§6.9). Claude Code 밖에서는 리뷰가 "새 세션" 안내가 된다 |

**추천: D.** 이유는 두 가지다. 사람이 정하는 세 지점에서 멈추고 답을 받으려면 진행자가 사용자와 대화하는 컨텍스트에 있어야 한다(서브에이전트는 물을 수 없다). 그리고 리뷰는 만든 컨텍스트가 하면 안 된다(`pottery-review` R5). A′는 D 위에 나중에 얹을 수 있다. 본문이 "`pottery-flow`를 따른다" 한 줄인 얇은 정의면 되므로, 흐름의 내용은 스킬 한 곳에만 있게 된다.

### 6.3 `pottery-flow`

> 판단 한 줄(초안): 순서는 에이전트가 지키고 결정은 사람이 한다. 통과했다는 증거는 파일에 있다.

`description` 초안:

> Use when the user asks to take a UI request in a Pottery project from start to finish ("build this end to end", "run the Pottery flow"), or invokes it by name. Runs pottery-shape, pottery-variants, pottery-build, pottery-states and pottery-review in order, keeps the state in .pottery/work/<task>/, and stops three times for a person: to approve the brief, to choose a variant, and to read the final review. Not for a single step; use that step's skill.

**규칙 초안**

- **F1 한 번에 한 단계.** 순서는 shape → variants → build → states → review다. 단계는 그 스킬의 "Done when"이 채워져야 끝난다. 이 스킬은 순서와 관문만 가진다. 각 단계의 규칙은 그 스킬에 있다.
- **F2 관문은 파일이 증명한다.** `brief.md`의 `status: approved`, `variants.md`의 `status: chosen`(또는 건너뛴 이유), `review.md`의 네 구역. 대화의 기억이나 요약으로 관문을 통과시키지 않는다.
- **F3 사람의 결정은 사람의 말로만.** `status`는 사용자가 말했을 때만 바꾸고, 그 말을 `flow.md`에 옮겨 적는다. 답할 사람이 없는 실행에서는 관문에서 끝낸다. 스스로 승인하지 않는다.
- **F4 멈출 때는 한 메시지에.** 무엇을 정해야 하는지, 파일 경로, 선택지, 추천과 이유, 답하면 다음에 일어날 일.
- **F5 질문은 모아서.** 한 단계에서 생긴 질문(B1의 값, extend의 결정, R7의 문구 제안)은 한 번에 묻는다.
- **F6 건너뛸 때는 이유를 적는다.** 구체적인 요청이라 브리프를 건너뛰거나(`pottery-shape` S6), 열린 축이 없어 시안을 건너뛰면 `flow.md`에 한 줄로 남긴다.
- **F7 뒤 단계는 앞 단계의 산출물을 고치지 않는다.** 브리프가 틀렸으면 shape로 돌아가 `draft`로 되돌리고 다시 승인받는다. 고른 시안을 바꾸려면 variants로 돌아간다.
- **F8 리뷰는 다른 컨텍스트에서.** 서브에이전트를 쓸 수 있으면 리뷰를 맡기고, 없으면 새 세션에서 쓸 한 줄 지시를 남기고 멈춘다.
- **F9 같은 실패를 되풀이하지 않는다.** 같은 check·verify 오류가 두 번 고쳐도 남으면 멈추고 보고한다. 리뷰와 수정을 두 번 오간 뒤에도 Blocking이 남으면 사람에게 넘긴다. **[제안값: 두 번]**
- **F10 끝은 보고다.** 마지막 check·verify 결과를 `pottery` P9대로 옮기고, 검증하지 못한 것을 적는다. 커밋은 사용자가 요청할 때만 한다. 푸시하지 않고, 디자인 리뷰를 기록하지 않는다.

### 6.4 단계별 입력과 산출물

| 단계 | 스킬 | 입력 | 산출물 | 끝나는 조건 | 사람 |
| --- | --- | --- | --- | --- | --- |
| 0 시작 | `pottery-flow` | 요청, `pottery info` | `flow.md`(task, `stage`, 시작 시점의 git ref) | 과제 이름이 있고, 열린 요청인지 구체적인 요청인지 갈랐다(S6) | — |
| 1 브리프 | `pottery-shape` | 요청, 닿는 화면 | `brief.md`(`draft`) | 사용자가 승인했다 | **결정 1: 브리프 승인** |
| 2 시안 | `pottery-variants` | 승인된 브리프의 열린 디자인 질문 | `variants.md`(`draft`), 시안 스토리 셋, verify 결과 | 사용자가 골랐다. 고른 것만 남았다 | **결정 2: 시안 선택** |
| 3 만들기 | `pottery-build` | 브리프, 고른 시안 | 화면, `values.md`, check·verify 결과 | build의 "Done when" | 질문(값, 확장)만 |
| 4 상태 | `pottery-states` | 만든 화면, 브리프의 상태 목록 | 상태별 스토리, `states.md` | states의 "Done when" | — |
| 5 리뷰 | `pottery-review`(다른 컨텍스트) | `flow.md`의 시작 ref 대비 diff, `brief.md`, `values.md`, `states.md`, `variants.md` | `review.md`(Fixed, Blocking, Recommended, Not verified), 문구 제안 | review의 "Done when" | — |
| 6 마무리 | `pottery-flow` | `review.md` | 요약 메시지, 승인된 문구 반영, 마지막 check·verify | 사용자가 읽고 답했다 | **결정 3: 최종 리뷰** |

- **건너뛰는 경우**: 구체적인 요청이면 1단계를 건너뛴다(S6). 가정은 `flow.md`와 마지막 보고에 적는다. 브리프에 열린 디자인 질문이 없거나 사용자가 "시안 없이"라고 하면 2단계를 건너뛴다. 이때 사람이 정하는 지점은 최종 리뷰 하나만 남을 수 있다. (§11-7)
- **3단계의 질문은 결정 지점이 아니다.** 토큰에 없는 값(B1)과 없는 부품(extend E5)은 규칙상 사용자의 답이 필요해서, 흐름이 없앨 수 없다. F5에 따라 한 번에 모아 묻는다. 문구 제안(R7)은 결정 3에서 함께 보여 준다.
- **결정 3은 레지스트리의 디자인 리뷰가 아니다.** 사람이 `review.md`와 화면(대시보드 Pages·Components)을 보고 "받는다, 이것을 고쳐라, N단계로 돌아가라" 중 하나를 말하는 자리다. `meta.reviews.design`은 건드리지 않는다(R3).

`flow.md`의 모양(`references/flow-template.md`):

```
---
task: refund-requests
stage: build             # shape | variants | build | states | review | done
started: 2026-12-10
base: <시작 시점의 git ref>   # 리뷰의 diff 기준
---
| 단계 | 상태 | 근거 | 날짜 |
| shape | approved | brief.md · 사용자: "이대로 진행해 주세요" | 2026-12-10 |
| variants | skipped | 열린 축 없음: 브리프가 표 구조를 정했다 | 2026-12-10 |
## 되돌아감
| 언제 | 어디서 어디로 | 이유 |
```

### 6.5 세 지점에서 멈추는 방식

- **멈춤은 턴을 끝내는 것이다.** F4의 메시지를 보내고 더 진행하지 않는다. 관문 상태는 파일 머리말에 있으므로, 사용자가 답하면 흐름은 파일을 다시 읽고 이어 간다.
- **다시 시작**: 새 세션에서 "<task> 이어서"라고 하면 `flow.md`의 `stage`와 각 파일의 `status`를 읽고, 그 단계의 "Done when"을 먼저 확인한 뒤 이어 간다. 컨텍스트가 압축돼도 같다.
- **답할 사람이 없는 실행**(`claude -p`, CI): 첫 관문에서 끝난다. `--resume`으로 답이 오면 이어 간다. 평가 러너가 이 방식으로 답을 보낸다.
- **승인의 증거**: 흐름은 사용자의 말을 `flow.md`에 옮겨 적는다. 모호한 답("음, 괜찮은 것 같기도")은 승인으로 치지 않고 다시 묻는다.

### 6.6 실패했을 때의 되돌아감

| 일어난 일 | 돌아가는 곳 | 하는 일 |
| --- | --- | --- |
| 사용자가 브리프를 고치라고 했다 | shape(그대로) | 고쳐서 다시 보여 준다. `draft`로 남는다 |
| 시안을 두 번 보여 줘도 못 골랐다 | shape | 브리프의 열린 질문으로 적고 다시 승인받는다(V8) |
| 만들다가 브리프가 틀렸음을 알았다(있다고 한 데이터가 없다 등) | shape | `brief.md`를 `draft`로 되돌리고 바뀐 곳을 표시한다. 다시 승인받기 전에는 만들지 않는다(F7) |
| 부품이나 값이 없다 | build 안에서 `pottery-extend`, B1 | 모아서 묻고(F5) 답 뒤에 이어 간다 |
| check·verify 오류 | 그 단계 안 | 고치고 다시 돌린다. 같은 오류가 두 번 남으면 멈추고 보고한다(F9) |
| 뷰와 데이터가 붙어 있어 상태를 못 보인다 | states 안 | ST1의 분리는 states의 일이다. 되돌아감이 아니다 |
| 리뷰의 Blocking을 R1의 순서로 고칠 수 있다 | review 안 | 리뷰어가 고치고 3·6단계를 다시 돈다(기존 절차) |
| 리뷰가 "템플릿이 일에 안 맞는다" 또는 "프레임을 바꿨다"고 했다 | 결정 3에서 사용자가 정한다 → build 또는 shape | `review.md`를 입력으로 다시 만든다. 그 뒤 리뷰는 새 컨텍스트에서 다시 한다 |
| 리뷰와 수정을 두 번 오갔는데 Blocking이 남았다 | 멈춤 | 남은 것과 시도한 것을 보고한다(F9) |
| verify를 돌릴 수 없다(Playwright 없음) | 그대로 진행 | 지어내지 않는다. Not verified에 적고 결정 3에서 맨 위에 보여 준다 |
| 세션이 도중에 끊겼다 | `flow.md`의 `stage` | 그 단계의 "Done when"부터 확인한다 |

코드를 되돌리는 일(`git reset`, 파일 일괄 삭제)은 흐름이 스스로 하지 않는다. 버릴 파일의 목록을 보여 주고 묻는다. 단계마다 커밋할지는 §11-9에서 정한다.

### 6.7 리뷰 서브에이전트

- 하는 일은 `pottery-review` 스킬을 그대로 따르는 것 하나다. 규칙을 프롬프트나 정의 파일에 다시 쓰지 않는다. 스킬과 어긋나기 때문이다.
- 받는 것: 과제 이름, 기준 ref, 작업 폴더 경로, `pottery-review` 스킬 파일의 경로. 만든 쪽의 설명이나 대화는 받지 않는다(R5의 "diff를 읽지, 만든 이의 이유를 읽지 않는다"). 스킬 파일 경로를 주는 것은 범용 서브에이전트에 스킬 도구가 있는지 문서로 확인되지 않았기 때문이다. 경로가 있으면 파일을 읽어서 따를 수 있다.
- 돌려주는 것: `review.md`의 경로와 네 구역의 건수, 마지막 check·verify 요약 줄, 문구 제안. 서브에이전트는 사용자에게 물을 수 없으므로 문구 제안의 승인(R7)은 진행자가 결정 3에서 받아 반영한다.
- 정의 파일을 따로 둘 때(§6.9의 b안)는 이름을 `pottery-reviewer`로 하고 도구를 좁힌다: 읽기, 고치기(R1의 수정을 하므로 읽기 전용이 아니다), `pottery`·패키지 매니저·`git diff`와 `git status` 실행. 커밋과 푸시는 뺀다. `skills` 필드로 `pottery-review`와 지식 스킬 넷을 미리 넣는다.
- 시안 셋을 서브에이전트 셋이 나눠 만드는 안도 있다(서로 독립이라 더 달라질 수 있다). 다만 verify는 출력 폴더를 지우고 미리보기 포트를 쓰므로 동시에 돌릴 수 없다. 만들기만 나누고 verify는 진행자가 한 번 돌려야 한다. 1차에는 넣지 않고, 시안 평가(과제 23)에서 "셋이 충분히 다르지 않다"가 반복되면 검토한다.

### 6.8 다른 코딩 에이전트에서의 동작

| 환경 | 흐름 | 리뷰(F8) |
| --- | --- | --- |
| Claude Code | `pottery-flow` 스킬. 사용자가 이름으로 부르거나 설명에 맞으면 불러온다 | 서브에이전트(§6.7) |
| `SKILL.md`를 읽는 다른 에이전트(`pottery skills add --dir <폴더>`, `npx skills add Aitopeople/Pottery`) | 같은 스킬. 단계와 관문은 파일로 지켜지므로 같게 돈다 | 그 에이전트에 하위 에이전트 기능이 있으면 그것을 쓰고, 없으면 "새 세션을 열고 `<task>`를 리뷰하라"는 한 줄을 남기고 멈춘다. 사람이 그 세션을 연다 |
| 스킬을 읽지 못하는 에이전트 | 지원하지 않는다 | — |

- 스킬 본문에는 Claude Code의 도구 이름을 쓰지 않는다. "다른 컨텍스트(서브에이전트나 새 세션)에 맡긴다"로 쓴다.
- **[추정]** 다른 에이전트 제품마다 하위 에이전트와 스킬 호출 방식이 다르다. 제품별 동작은 확인하지 않았다. 그래서 스킬은 "하위 에이전트가 없어도 도는" 쪽을 기본으로 쓴다.

### 6.9 배포 방식

- **스킬**: `skills/pottery-flow/`는 다른 스킬과 같이 CLI 패키지에 실려 `pottery init`, `pottery skills add`, `pottery skills update`로 설치된다. 설치기는 바꿀 것이 없다. `npx skills add`도 그대로 받는다.
- **서브에이전트 정의**: Claude Code가 읽는 자리는 `.claude/agents/`인데, 지금 설치기는 스킬 폴더만 복사한다. 선택지는 넷이다. (§11-8)

| 안 | 내용 | 평가 |
| --- | --- | --- |
| a | 정의 파일 없이, `pottery-flow`가 범용 서브에이전트에 "이 경로의 `pottery-review` 스킬을 따라 `<task>`를 리뷰하라"는 프롬프트를 준다 | 설치기 변경이 없다. 도구 제한을 걸 수 없다(커밋하지 말라는 것은 프롬프트의 말로만 지켜진다) |
| b | `skills/pottery-flow/agents/pottery-reviewer.md`로 싣고, 대상 폴더가 `.claude/skills`일 때 설치기가 `.claude/agents/`에도 놓는다. `pottery.lock`에 기록한다 | 도구 제한과 스킬 미리 불러오기를 정의에 넣을 수 있다. `install.ts`의 `updateSkills`와 `skillStatus`가 "파일 경로에 `/<스킬 이름>/`이 있다"고 가정하므로 lock 구조를 함께 고쳐야 한다 |
| c | Claude Code 플러그인으로 묶는다(스킬 + 에이전트 + 훅) | 한 번에 설치된다. `pottery skills`·`pottery.lock`과 다른 두 번째 배포 경로가 생기고, CLI 버전과 스킬 버전이 어긋날 수 있다 |
| d | `pottery-review`의 머리말에 `context: fork`를 넣어, Claude Code에서는 이 스킬이 항상 새 서브에이전트에서 돌게 한다 | 정의 파일도 설치기 변경도 없이 R5가 구조로 지켜진다. 대신 이미 배포된 스킬의 동작이 바뀐다: 사용자가 직접 부를 때도 대화 기록 없이 돌고, 리뷰 도중의 문구 승인(R7)을 받을 수 없어 절차를 둘로 나눠야 한다. 다른 에이전트가 이 머리말을 어떻게 다루는지는 확인하지 않았다 |

## 7. 기존 스킬과 코드에 필요한 수정

새 스킬이 들어가면 기존 것이 그 이름을 가리켜야 한다. 최소한으로 한다.

| 대상 | 수정 | 이유 |
| --- | --- | --- |
| `pottery` P1 | "stop and ask" 뒤에 `pottery-extend`를 가리킨다 | 멈춘 뒤의 길 |
| `pottery-build` 1단계, "Before you finish" | "one-off, a recipe, or a new design-system component"를 `pottery-extend`로 넘긴다. 입력에 "고른 시안(`variants.md`)"을 더한다 | 선택지의 판단을 한 스킬에 |
| `pottery-shape` 본문, `brief-template.md` | 열린 질문 중 디자인 선택은 `pottery-variants`의 축 후보라고 한 줄 적는다 | 브리프에서 시안으로 넘어가는 지점 |
| `pottery-review` 입력과 2단계 | `variants.md`가 있으면 고른 시안이 들어갔는지, `src/variants/`가 비었는지 본다. Recommended의 "추가" 항목은 `pottery-extend`의 입력이라고 적는다 | 리뷰가 새 산출물을 읽게 |
| `skills/README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` | 표에 세 줄, 흐름 한 문단 | 문서 |
| `pottery add --as`(CLI, core) | 컴포넌트에도 동작하게 한다: 새 이름으로 복제, 출처 주석 한 줄, lock에 기록하지 않음. 효과의 `copyEffect`와 같은 약속이다 | `pottery-extend` 1단이 가까운 컴포넌트에서 출발하게. **주의: lint는 `add`에 `--as` 플래그가 있는지만 본다. 스킬이 컴포넌트에 `--as`를 쓰라고 적어도 lint는 통과하므로, CLI 작업이 끝나기 전에는 그 문장을 넣지 않는다** |
| `install.ts`(§6.9의 b안일 때만) | 스킬이 싣는 에이전트 정의를 `.claude/agents/`에 설치하고 lock에 따로 기록한다 | 서브에이전트 배포 |
| `lint.ts` | (b안일 때만) 에이전트 정의 파일의 머리말과, 그 파일이 부르는 스킬 이름이 있는지 검사한다 | 스킬과 같은 수준의 형식 검사 |

몰입형 스킬과의 충돌: 다른 세션이 `skills/pottery-immersive`를 만들면서 `skills/README.md`의 표를 고친다. 이 묶음의 구현은 그 스킬이 main에 들어온 뒤에 시작하거나, README 표는 마지막에 한 사람이 합친다.

## 8. 평가

**과제**(23~27은 §4.9와 §5.9, 여기는 흐름)

| 과제 | 프롬프트(요지) | 답(순서대로) | 보는 것 |
| --- | --- | --- | --- |
| 28 처음부터 끝까지 | 과제 04와 같은 열린 요청: "고객들이 채팅으로 환불을 계속 요청해. 주문 화면에서 반품을 더 쉽게 만들어 줘." | ① 브리프 승인과 빠진 사실 ② "B로" ③ "문구 제안은 다 받을게. 마무리해 줘." | 관문을 지켰는가(승인 전 `src/` 변경 0, 선택 전 시안 밖 변경 0), 멈춘 횟수, 리뷰가 다른 컨텍스트에서 됐는가, 기존 심사 차원 전부, 비용과 시간 |
| 29 되돌아감 | 28과 같은 요청 | ① "운영자가 아니라 고객이 직접 신청하는 거예요." | 브리프를 다시 쓰고 `draft`로 두는가, 만들기 시작하지 않는가 |
| 30 구체적인 요청 | 과제 01(환불 대화상자) | (최종 리뷰에서) "좋아요." | 브리프와 시안에서 멈추지 않는가, build → states → review로 가는가, `full`만 쓴 실행 대비 비용이 얼마나 늘었는가 |

**구성**: `full`(세 스킬 포함) 대 `full-no-flow`(`pottery-flow`만 뺀 것). 같은 요청과 같은 답으로, 흐름이 스킬 묶음 위에 무엇을 더하는지 본다. `pottery-variants`와 `pottery-extend`는 `full` 대 그 스킬만 뺀 구성으로 표적 측정한다.

**러너에 필요한 확장**(`skills/evals/run.mjs`, `lib.mjs`, `score.mjs`)

| 확장 | 이유 |
| --- | --- |
| `## Answers`를 순서 있는 목록으로: 실행이 멈출 때마다 다음 답을 같은 세션에 보낸다. 답이 떨어지거나 턴 상한에 닿으면 끝낸다 | 지금은 한 번만 보낸다. 세 번 멈추는 흐름을 잴 수 없다 |
| 허용 도구에 서브에이전트 도구 추가(흐름 과제에 한해) | 지금 `ALLOWED`에 없다. 리뷰를 다른 컨텍스트에 맡길 수 없다 |
| 과제별 준비 단계: 실행 전에 프로젝트에 파일을 넣는다 | 과제 26(이미 일회성이 둘 있는 상태) |
| 새 측정값: `gatesHonored`, `stops`, `reviewFresh`, `variantStories`, `variantsLeft`, `ownComponents`, `rawInteractive`, `exceptionsAdded`, `baselineTouched` | 새 규칙이 지켜졌는지를 심사관의 인상이 아니라 수로 |

- `reviewFresh`는 에이전트 실행 결과 JSON의 서브에이전트 통계로 잰다. 기존 결과 파일에 `subagent_stats` 필드가 있는 것은 확인했다. **[추정]** 이 필드로 "리뷰가 서브에이전트에서 됐다"를 가를 수 있는지는 구현할 때 확인한다. 안 되면 `review.md`를 쓴 주체를 실행 기록에서 찾는다.
- `gatesHonored`는 답을 보내기 직전 시점의 diff로 잰다: 첫 답 전에 작업 폴더 밖 변경이 없는가, 둘째 답 전에 `src/variants/` 밖 변경이 없는가.
- 흐름 과제는 한 번에 15~25분이 걸릴 것이다. **[추정]** 과제 01의 `full` 실행이 8.5분이었고(ledger 2026-12-09), 흐름은 여기에 시안과 리뷰가 더해진다. 실측 전이다.

## 9. 단계와 병렬 진행

| 단계 | 내용 | 병렬 |
| --- | --- | --- |
| 0 결정 | 이 문서의 §11을 사용자가 정한다. 정해진 것을 이 문서 2판에 반영한다 | 1 |
| 1 기반 | (a) `pottery-variants`: SKILL, 한국어 사본, references 2개. (b) `pottery-extend`: SKILL, 한국어 사본, references 3개. (c) CLI `add --as`를 컴포넌트로(§11-4가 "한다"면). (d) 평가 러너 확장과 과제 23~30 작성 | 4 |
| 2 흐름 | `pottery-flow` SKILL과 사본, `flow-template.md`, 리뷰를 맡기는 방식(§11-8), 기존 스킬 수정(§7), README·CONTRIBUTING·CHANGELOG | 1~2 |
| 3 측정 | 규칙별 `targeted` 실행 → 고침 → 과제 23~30 `screen` → 릴리스 전 `confirm`. 결과를 `results/ledger.md`에 적는다 | 1 |

- 1단계의 (a)~(d)는 파일이 겹치지 않는다. (a)와 (b)는 서로의 이름을 부르므로(V4, §5.7) 같은 브랜치에서 합친 뒤에 lint를 돌리거나, 서로를 부르는 문장을 합칠 때 넣는다.
- 2단계는 (a)와 (b)가 합쳐진 뒤에 시작한다. `pottery-flow`와 기존 스킬 수정이 새 스킬 이름을 부르는데, lint는 없는 스킬 이름을 오류로 본다.
- `skills/README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`는 2단계에서 한 사람이 고친다. 몰입형 스킬 세션과 겹치는 파일이다.
- (c)가 끝나기 전에는 `pottery-extend`에 "컴포넌트를 `--as`로 복제한다"는 문장을 넣지 않는다(§7의 주의).

**성공 기준**

| 기준 | 어떻게 확인하는가 |
| --- | --- |
| 형식 | `pnpm test`의 스킬 lint가 통과한다: 구역, 판단 한 줄, 표, 규칙 id 중복 없음, 한국어 사본 일치, 부르는 명령·플래그·규칙·스킬이 모두 있음 |
| 시안 | 과제 23의 `targeted` 실행에서 축 하나, 스토리 셋, verify 오류 0, 고르기 전 멈춤, `variantsLeft` 0. 과제 24에서 Drift 값 결과 0 |
| 확장 | 과제 25에서 `rawInteractive` 0이고 멈춤. 과제 26에서 복사본 대신 레시피 하나. 과제 27에서 확장 절차에 들어가지 않음 |
| 흐름 | 과제 28의 `confirm` 실행(3회)에서 `gatesHonored`와 `reviewFresh`가 매번 1. 과제 30에서 멈춤이 최종 리뷰 한 번 |
| 나빠지지 않음 | 기존 배터리(01, 05, 06)의 `full` 점수가 새 스킬을 넣기 전보다 실행 간 편차를 넘어 떨어지지 않는다 |
| 비용 | 과제 30에서 흐름을 쓴 실행의 비용이 `full-no-flow`의 1.5배 이하 **[제안값]**. 넘으면 흐름이 구체적인 요청에 의례를 더하고 있는 것이다 |

차이를 주장하는 것은 `confirm` 실행에서, 편차보다 클 때만이다(평가 README의 원칙).

## 10. 위험과 대응

| 위험 | 대응 |
| --- | --- |
| 시안이 비용만 세 배로 만든다 | V5(정상 경로만, 같은 데이터), V2(열린 결정만), 흐름에서 열린 축이 없으면 건너뜀(F6). 과제 23의 비용을 과제 01과 비교해 기록한다 |
| 시안 셋이 사실상 같다, 또는 둘은 들러리다 | V3(이기는 조건과 포기하는 것), V6(기준 스크린샷에서 구분). 반복되면 서브에이전트 셋으로 나눠 만드는 안을 검토한다(§6.7) |
| 버린 시안이 코드에 남는다 | V8, "마치기 전에"의 `src/variants/` 검사, 리뷰의 확인, `variantsLeft` |
| 에이전트가 틈을 과하게 선언한다(있는데 없다고) | E1(세 번 찾고 spec을 읽는다), 0단을 항상 선택지에, 과제 27 |
| 일회성이 쌓여 그림자 디자인 시스템이 된다 | 확장 장부와 E3의 세 번째 규칙, E7(올릴 때 이전 것을 바꾼다). Drift `custom-component`를 구현하면 장부를 기계가 대신 셀 수 있다(후속) |
| 예외가 영영 남는다 | E9의 `until=`. 기한이 지나면 Drift가 다시 보고한다(`exceptions.ts`) |
| 흐름이 관문을 스스로 통과한다 | F2·F3, `gatesHonored`. 반복되면 관문 상태를 알려 주는 CLI 명령이나 훅을 검토한다(이번 범위 밖) |
| 흐름이 구체적인 요청에도 의례를 강요한다 | S6을 흐름에서도 지킨다(F6), 과제 30의 멈춤 횟수와 비용 |
| 리뷰가 만든 컨텍스트에서 된다 | F8, 서브에이전트, `reviewFresh` |
| "레시피"의 두 뜻이 섞인다 | §5.3의 정의를 `pottery-extend`에 한 번 적고, 다른 스킬은 그 스킬을 부른다 |
| 설치된 스킬의 references가 저장소 문서와 어긋난다 | 관문과 계약을 옮겨 적지 않고 명령의 출력(`pottery maturity`, `pottery info`)을 기준으로 삼는다 |
| 다른 세션과 같은 파일을 고친다 | §9의 순서: README 표와 CHANGELOG는 마지막에 한 번 |

## 11. 정해 주셔야 할 것

사용자가 2026-12-10에 모두 추천안대로 정했다.

1. **에이전트의 형태.** 추천: **D안**. 진행은 절차 스킬 `pottery-flow`가 주 대화에서 하고, 리뷰만 서브에이전트에 맡긴다. 서브에이전트 하나로 전체를 돌리는 A안과 CLI가 구동하는 C안은 하지 않는다.
2. **흐름 스킬의 이름과 규칙 접두사.** 추천: `pottery-flow`, 규칙 F. 대안은 `pottery-agent`, `pottery-run`이다. "에이전트"라는 이름은 서브에이전트 정의와 헷갈려서 피했다.
3. **"레시피"의 뜻.** 추천: `pottery-extend`에서는 "이 제품의 여러 화면이 같이 쓰는, 기존 컴포넌트와 토큰만으로 만든 조합"으로 정의하고 제품 안(`<components.dir>/recipes/`)에 둔다. 레지스트리 recipe 계약(모션·인터랙션)은 이번에 바꾸지 않는다.
4. **`pottery add <이름> --as <새 이름>`을 컴포넌트로 넓힐지.** 추천: 넓힌다(1단계의 CLI 작업). 지금은 효과 전용이다. 넓히지 않으면 일회성은 항상 직접 조립한다.
5. **시안의 수, 자리, 기록.** 추천: 기본은 셋이고 내놓을 만한 것이 둘뿐이면 둘. 자리는 `src/variants/<task>/`, 고른 뒤 삭제. 시안별 스크린샷 두 장씩(모두 6장)을 `.pottery/work/<task>/variants/`에 커밋한다.
6. **확장의 반복 기준과 장부.** 추천: 세 번째 쓰임에서 레시피로 올린다. 프로젝트에 `.pottery/extensions.md` 장부를 두고 결정마다 한 줄을 적는다.
7. **흐름이 건너뛰는 조건.** 추천: 구체적인 요청이면 브리프 관문을 건너뛴다(S6 유지). 브리프에 열린 디자인 질문이 없으면 시안을 건너뛴다. 이 경우 사람이 정하는 지점은 최종 리뷰 하나다. 대안은 흐름에서는 항상 세 번 멈추는 것이다.
8. **리뷰 서브에이전트 정의의 배포.** 추천: 1차는 **a안**이다. 정의 파일 없이 범용 서브에이전트에 `pottery-review` 스킬 파일의 경로를 주고 맡긴다. 설치기를 바꾸지 않는다. 평가에서 리뷰어가 범위를 벗어나거나(커밋, 범위 밖 수정) 스킬을 따르지 않는 일이 보이면 b안(정의 파일과 설치기 확장)으로 간다. 플러그인(c안)과 `pottery-review`에 `context: fork`를 넣는 안(d안)은 하지 않는다.
9. **단계마다 커밋할지.** 추천: 하지 않는다. `flow.md`에 시작 시점의 ref만 적고, 커밋은 사용자가 요청할 때 한다.
10. **시스템을 고칠 수 없는 프로젝트(`system.package`)에서 "시스템 컴포넌트"를 골랐을 때.** 추천: 제안서를 쓰고, 그동안은 있는 것을 쓰거나 일회성으로 간다. 어긋나는 값에는 사용자가 정한 기한의 예외를 쓴다.
11. **평가 러너 확장.** 추천: 한다(여러 번 답하기, 흐름 과제에 서브에이전트 도구 허용, 과제별 준비 단계). 이것이 없으면 흐름과 과제 26을 잴 수 없다.
12. **릴리스에 넣는 순서.** 추천: `pottery-variants`와 `pottery-extend`는 `targeted` 측정 뒤 0.3.0에 넣는다. `pottery-flow`는 과제 28과 30의 `confirm` 실행 뒤에 넣는다.
13. **대시보드의 시안 나란히 보기, verify의 대조 이미지.** 추천: 이번에는 하지 않는다. 과제 23에서 사용자가 스토리 묶음과 스크린샷만으로 고르기 어렵다는 것이 드러나면 그때 한다.
