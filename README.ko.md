<p align="center">
  <img src="docs/assets/hero.webp" alt="pnpm pottery dev로 여는 테마 편집기 위의 Pottery 워드마크" width="100%" />
</p>

<h1 align="center">Pottery</h1>

<p align="center">
  디자인 시스템이라는 점토로 빚는, 동작하는 UI
</p>

<p align="center">
  <b>초기 개발 중</b> · <a href="https://react.dev">React 19</a>, <a href="https://base-ui.com">Base UI</a>, <a href="https://tailwindcss.com">Tailwind CSS v4</a> 기반
</p>

<p align="center">
  <img alt="status: alpha" src="https://img.shields.io/badge/status-alpha-b9532c" />
  <img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-2e6eec" />
  <img alt="node 22.18+" src="https://img.shields.io/badge/node-22.18%2B-198749" />
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-f69220" />
</p>

<p align="center">
  <a href="#빠른-시작">빠른 시작</a> · <a href="#할-수-있는-일">할 수 있는 일</a> · <a href="#명령">명령</a> · <a href="#문서">문서</a> · <a href="#개발">개발</a> · <a href="LICENSE">라이선스</a> · <a href="README.md">English</a>
</p>

---

Pottery는 디자인 시스템과 그걸로 만든 UI, 그리고 둘이 어긋나지 않게 하는 검사를 한 흐름으로 묶어요.

- **바로 쓸 수 있는 디자인 시스템**에는 토큰, Base UI로 만든 컴포넌트 106개, 페이지 템플릿 21개가 있다. 프로젝트에 소스로 복사해 팀이 직접 고칠 수 있다.
- **CLI**는 필요한 역할에 맞는 컴포넌트를 먼저 찾고, 원할 때 예시 템플릿도 설치해요. 맞는 컴포넌트나 토큰을 찾아 주고, 코드(Drift)와 렌더된 화면(`verify`)을 검사해요.
- **로컬 대시보드**: 토큰을 고치면서 바로 미리 보고, 페이지에서 props를 고칠 수 있어요. 코드가 디자인 시스템에서 벗어난 곳도 보여 줘요.
- **에이전트 스킬**: 코딩 에이전트도 같은 방식으로 일해요. 쓰기 전에 찾아보고, 토큰을 쓰고, 만든 화면을 스스로 검사해요.

## 빠른 시작

Node 22.18 이상과 pnpm이 필요해요. npm도 쓸 수 있어요.

**1. Vite + React + Tailwind CSS v4 프로젝트 만들기**

이미 프로젝트가 있다면 건너뛰어도 돼요.

```bash
pnpm create vite@latest my-app --template react-ts
cd my-app
pnpm install
pnpm add tailwindcss @tailwindcss/vite
```

컴포넌트는 서로를 `@/`로 불러와요. `vite.config.ts`에서 `@`가 `src`를 가리키게 하고 Tailwind 플러그인을 넣어 주세요.

```ts
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
```

`tsconfig.app.json`의 `compilerOptions`에도 같은 경로를 넣어 주세요.

```json
"paths": { "@/*": ["./src/*"] }
```

**2. Pottery 설치하고 기본 디자인 시스템 가져오기**

```bash
pnpm add -D @ptry/cli @ptry/design-system
pnpm pottery init --package @ptry/design-system --components button,table
pnpm add @base-ui/react
```

`init`이 하는 일은 이래요.

- `pottery.config.ts`와 `src/styles/global.css`를 만들어요. `global.css`에는 Tailwind와 디자인 시스템 토큰이 들어 있어요.
- 고른 컴포넌트를 스토리와 함께 `src/components/ui`에 복사하고 `pottery.lock`에 기록해요.
- 에이전트 스킬을 `.claude/skills`에 설치해요.

마지막에는 컴포넌트에 필요한 패키지를 알려 줘요. 위 예시에서는 `@base-ui/react`라서 세 번째 줄로 설치했어요.

Next.js 프로젝트에서는 `init`이 `pottery.config.ts`에 `rsc: true`도 넣어요. 그러면 브라우저에서 실행해야 하는 컴포넌트가 `"use client"`로 시작해서 서버 페이지에서 바로 쓸 수 있어요. 앱은 `src` 폴더를 쓰도록 만들고 `@/*`가 `./src/*`를 가리키게 해 주세요. 다른 곳을 가리키면 `init`이 멈추고 무엇을 바꿀지 알려 줘요. `src/app/layout.tsx`에서는 템플릿의 스타일시트 대신 `src/styles/global.css`를 불러와 주세요. 전에 설정한 프로젝트라면 `rsc: true`를 직접 넣고, 설치한 컴포넌트는 `pnpm pottery add <이름> --dry-run`으로 바뀌는 내용을 먼저 확인해 주세요.

**3. 디자인 시스템 스타일 연결하기**

`src/main.tsx`에서 템플릿의 스타일시트 대신 새로 만든 스타일시트를 불러와 주세요.

```diff
-import './index.css'
+import './styles/global.css'
```

**4. 컴포넌트 써 보기**

```tsx
// src/App.tsx
import { Button } from "@/components/ui/button";

export default function App() {
  return <Button>Save</Button>;
}
```

`pnpm dev`로 앱을 띄워 보세요. `pnpm pottery dev`를 실행하면 http://127.0.0.1:4100 에서 대시보드가 열리고, 컴포넌트와 스토리를 볼 수 있어요.

npm을 쓴다면 `pnpm pottery …` 대신 `npx pottery …`로 실행하면 돼요. 결과를 한국어로 보려면 `--lang ko`를 붙이거나 `POTTERY_LANG=ko`를 설정해 주세요.

pnpm 12는 공개된 지 하루가 지난 버전만 설치해요. 그래서 Pottery 새 버전이 나온 날에는 `pnpm add`가 그 전 버전을 설치하고, 다음 날부터 새 버전을 설치해요.

## 할 수 있는 일

### 필요한 역할부터 찾기

`pnpm pottery find --kind component "데이터 표"`로 부품을 찾고 `pnpm pottery info data-table --json --brief --spec --lang ko`로 지원 기능과 사용자가 결정할 내용을 확인하세요. 열 이름과 순서, 어떤 정보를 펼칠지는 제품이 정해요.

### 선택 사항인 페이지 예시

기존 화면이나 사용자가 요청한 템플릿을 살필 때는 다음처럼 시작할 수 있어요.

```bash
pnpm pottery build "상태 탭과 일괄 승인이 있는 반품 요청"
pnpm pottery add queue-page
```

`build`는 인터넷이나 AI 모델 없이 동작해요. 알려 주는 건 이래요.

- 요청에서 찾은 컴포넌트 후보
- 목적에 맞는 템플릿이 있는지, 아니면 내용에 맞게 직접 배치하는 편이 나은지
- 참고할 템플릿과 다음 후보 2개
- 템플릿마다 아이디어와 맞지 않는 점
- 브리프에서 채워야 할 내용
- 고른 템플릿에 없는 컴포넌트

맞는 템플릿이 없으면 내용에 맞게 직접 배치하라고 알려 주고, 참고할 만한 예시가 있으면 함께 보여 줘요. 템플릿 없이 시작해도 돼요. 페이지를 어떻게 구성할지는 페이지가 정해요([구성](docs/composition.ko.md)).

`add`는 템플릿을 `src/pages`에 설치해요. Next.js는 이 폴더의 파일을 모두 라우트로 보기 때문에 `src/screens`에 설치하고, 직접 만든 `src/app/<경로>/page.tsx`에서 페이지를 불러와 쓰면 돼요. 이미 `src/pages`에 템플릿을 설치한 프로젝트는 그 위치를 그대로 쓰고, `preview.pages`를 지정하면 그 설정을 따라요. 구획(섹션), 상태마다 하나씩인 스토리, `content.ts`가 함께 와요. 제품에 맞춰 데이터와 동작, 권한을 연결하고 예시 문구도 교체하세요. 에이전트는 `build --json` 결과를 읽어요.

| 템플릿 | 답하는 질문 |
| --- | --- |
| `card-grid` | 표지를 보고 어떤 프로젝트를 열거나 즐겨찾기에 추가할까요? |
| `inbox-page` | 아직 읽지 않은 메시지는 무엇이고, 어디서 이어서 처리할까요? |
| `kanban-board` | 각 단계에 어떤 작업이 있고 다음에는 어디로 옮겨야 하나요? |
| `calendar-page` | 어떤 일정이 있고 언제 새 예약을 넣을 수 있나요? |
| `unified-results` | 워크스페이스 전체에서 프로젝트, 문서, 작업을 어떻게 찾을까요? |
| `list-page` | 어떤 레코드가 있고, 무엇을 할 수 있나요? |
| `queue-page` | 어떤 요청이 기다리고 있고, 어떻게 다음 단계로 넘기나요? |
| `detail-page` | 이 레코드는 지금 어떤 상태이고, 다음엔 무슨 일이 일어나나요? |
| `form-page` | 레코드를 만들거나 바꾸려면 무엇을 입력하나요? |
| `settings-page` | 이 설정을 어떻게 바꾸고 저장하나요? |
| `dashboard-overview` | 지금 어떻게 되고 있나요? |
| `dashboard-comparison` | A와 B는 어떻게 다른가요? |
| `status-page` | 왜 이 페이지를 볼 수 없고, 어디로 가면 되나요? |
| `members-page` | 워크스페이스 멤버의 권한은 무엇이고, 아직 수락하지 않은 초대는 누구에게 보냈는가? |
| `form-wizard` | 설정을 여러 단계로 나눠 진행하고 중단한 곳에서 이어 하려면 어떻게 하는가? |
| `billing-page` | 이 계정은 어떤 요금제를 쓰고, 얼마나 사용했으며, 어떤 청구서를 받았는가? |
| `auth-page` | 어떻게 로그인하고, 코드를 확인하거나 계정 접근 권한을 되찾는가? |
| `landing-output` | 이 제품이 무엇을 만들어 주고, 그 값을 왜 믿을 수 있나요? |
| `landing-moment` | 언제 움직여야 하고, 놓치면 어떻게 되나요? |
| `landing-event` | 하루를 낼 만한 행사인가요? 가려면 무엇을 알아야 하나요? |
| `landing-demo` | 써 보면 무엇이 달라지고, 어디까지 해 주나요? |

0.2.0에서 템플릿 8종을 도입하고 0.3.0에서 4종을 추가했다. 0.4.0에서는 프로젝트 갤러리, 받은편지함, 통합 검색 템플릿 3종을 실험 단계로 추가했다. 0.7.4에서는 랜딩 페이지 템플릿 4종을 실험 단계로 추가했다.

한 건씩 찾는 화면은 [`list-page`](design-system/templates/list-page/template.ko.md)를 설치하고 `<ListPage responsive />`로 렌더링한다. 목록 너비가 40rem 미만이면 카드로 전환한다. 현재 페이지에서 선택한 항목은 너비가 바뀌어도 유지하고 검색·필터·정렬·페이지가 바뀌면 해제한다. 열끼리 비교하는 화면은 기본 표를 유지한다. 목록 스토리의 `ResponsiveMembers`, `InvoiceDetail`, `PurchaseHistory`에서 확인할 수 있다. [Table 예시](design-system/components/table/spec.ko.md)에서는 프로젝트 행을 펼쳐 예산 내역을 확인한다.

`InvoiceList`는 좁은 화면에서 번호·금액·상태를 먼저 보여 준다. `GroupedInvoices`에서 결제 상태별 합계와 페이지 소계를 비교할 수 있다. `WorkLog`에서는 작업 시간과 담당자를 수정한다. `SaveFailed`와 `TimeConflict`로 입력을 유지한 채 재시도하거나 최신 값을 선택하는 과정을 확인한다. 이 예시들은 로컬 데이터만 사용한다.

템플릿은 한 가지 페이지를 상태까지 갖춰 완성한 예시예요. 그 모양을 그대로 쓸 때를 위해 구획마다 필수, 선택, 예시(바꿔 쓰는 자리) 중 하나로 표시돼 있고, 내용에 다른 배치가 맞으면 바꿔도 돼요. 언제 쓰지 말아야 하는지는 템플릿의 `template.ko.md`에 있어요. 템플릿이 지켜야 할 규칙은 [`design-system/templates/README.md`](design-system/templates/README.md)에서 볼 수 있어요.

랜딩 템플릿 4종은 이펙트, 큰 제목, 카드, 스크롤 장면을 함께 쓴 완성 화면이에요. 한국어와 영어 문구가 모두 들어 있고 `PageShell`은 쓰지 않아요. 페이지 색은 `content.ts`에 있으니 예시 문구와 함께 제품에 맞게 바꾸세요.

### 맞는 컴포넌트와 토큰 찾기

```bash
pnpm pottery find 날짜 선택         # 컴포넌트, 토큰, 템플릿, 셰이더 조각을 낱말로 찾아요 (영어, 한국어)
pnpm pottery find --value 16px    # 디자인 값에 맞는 토큰을 찾아요. 정확히 같은 값이 먼저 나와요
pnpm pottery info                 # 버전, 설치한 컴포넌트, 토큰 이름, Drift 규칙을 보여 줘요
```

찾은 결과마다 코드에 무엇을 쓰면 되는지(`import { DatePicker } from "@/components/ui/date-picker"`, `p-md`)와 설치했는지 알려 줘요. 비슷한 결과가 둘이면 하나를 골라 주지 않고, 애매하다고 알려 줘요. 에이전트는 `info --json` 결과를 읽어요.

### 코드 검사하기

```bash
pnpm pottery check
```

Drift는 코드가 디자인 시스템에서 벗어난 곳이에요. 이런 걸 찾아요.

- 토큰 대신 직접 쓴 값
- 컴포넌트 모양을 바꾸는 클래스
- 이름이 없는 아이콘 버튼
- 디자인 시스템 말투에서 벗어난 문구
- 덜 만든 페이지

화면별 크기, 간격, 모서리, 색상은 기본적으로 검토할 경고로 표시해요. 제품에서 더 엄격하게 검사하려면 `drift.rules`에 규칙과 이유를 적으세요.

대시보드 **컴포넌트 정리**(`#cleanup`)에서 사용처, 연결 화면과 중복 구현을 확인하세요. 보관하거나 통합할 때는 미리보기를 보고 확정해요. 파일이 그대로라면 **변경사항**에서 되돌릴 수 있어요. 외부 사용처는 직접 확인하세요. 레지스트리 파일과 경로가 불분명한 경우는 자동으로 바꾸지 않아요.

찾은 곳마다 대신 쓸 토큰이나 고치는 방법을 함께 알려 줘요. 오류가 있으면 `check`가 종료 코드 1을 내서 CI에서도 쓸 수 있어요. 규칙은 [docs/drift.md](docs/drift.md)에 있어요(영어).

### 렌더된 화면 검사하기

```bash
pnpm add -D playwright
pnpm exec playwright install chromium
pnpm pottery verify --changed
```

`verify`는 스토리와 페이지를 Chromium에서 여러 조건으로 띄워요.

- 디자인 시스템의 `devices.ts`에 있는 화면 폭, 색 모드, 고대비, 글자 크기
- 한국어. 페이지는 `<html lang="ko">`만 있는 상태로도 한 번 더 띄워서, 영어로 남은 제품 문구를 찾아요
- 의사 번역(번역됐을 때 늘어날 길이만큼 영어를 늘린 것)
- 동작 줄이기

그리고 접근성 위반(axe, 대비 포함), 실행 오류, 가로로 넘친 화면, 칸 안에서 잘린 글자를 알려 줘요. 실행할 때마다 스크린샷을 `.pottery/cache/verify`에 남겨요. `--changed`는 바꾼 파일에 대응하는 예제와 페이지(대응 파일이 없으면 같은 폴더), 로컬 import·재내보내기를 거쳐 쓰는 화면과 동적 참조 등으로 영향이 불확실한 화면도 포함해요. 공통 스타일, 미리보기 설정, 잠금 파일과 프로젝트 설정을 바꾸면 전체가 선택될 수 있어요. `coverage.review`에서 불확실한 참조를 확인하세요. 추적하지 못한 별칭, 외부 패키지나 실행 중 데이터의 영향은 해당 화면을 직접 지정해 검사하세요.

`pnpm pottery verify --changed --plan`으로 비용을 먼저 살펴보세요. 중간 확인은 `--quick`으로 하고 리뷰 전에는 일반 검사를 완료하세요. 입력이 고정된 경우 처음부터 `--resume <키>`를 붙이면 완료한 근거를 `.pottery/cache/verify-runs`에 보존해요. 외부 데이터·의존성·환경이 바뀌면 키도 변경하세요. [검증 단계](CONTRIBUTING.md#choosing-checks-during-development)에서 차이를 볼 수 있어요.

공용 레이아웃을 바꾸거나 태그가 없는 새 화면을 점검할 때는 `pnpm pottery verify --changed --stress`를 쓰세요. 선택한 모든 대상에서 compact 밀도와 한국어 터치·글자 2배 조건(360px, 320×640, 360×280)을 실행해요. `--set full`까지 주면 마지막 두 조건은 설치된 Firefox와 WebKit에서도 실행해요. 키보드 흐름·느린 데이터·몰입형 효과는 해당 태그가 필요해요. 다음 실행에서 캐시가 교체되므로 보관할 자료는 따로 복사해 두세요.

JSON 보고서의 `coverage`에서 전체·선택·미실행 대상과 조건별 대상·실행 수, 빠진 브라우저와 태그를 구분해 볼 수 있어요. 태그 조건만 골랐는데 일치하는 항목이 없는 경우를 포함해 실행할 항목이 없으면 설정 오류로 끝나요. 검사 결과를 공유할 때 경고와 `notChecked`를 확인하세요. 말줄임에 펼침 버튼이 있으면 키보드와 터치로 원문을 끝까지 읽을 수 있는지도 확인하세요.

열린 달력이나 이름이 긴 첨부파일처럼 공간이 부족해지기 쉬운 스토리에 `tags: ["reflow"]`를 붙이세요. `verify`는 그 스토리만 360px 터치 화면에서 한국어 글자를 두 배로 키워 한 번 더 검사해요. 같은 조건으로 320×640은 `narrow`, 360×280은 `short` 태그를 사용해요. 전체 검사에서는 설치한 Firefox와 WebKit에서도 두 조건을 실행해요. 그룹과 입력의 이름이 같으면 `fill` 단계의 `label`과 `value`에 입력의 `role`도 지정하세요.

밀도에 따라 크기가 달라지면 `density-aware` 태그로 프로젝트의 compact 토큰을 적용해 검사해요. 실제 fetch나 XHR 요청이 있는 스토리에는 `data-loading`을 붙이세요. 이 조건에서는 각 요청을 800ms 늦게 시작해요. Promise만 사용한 모의 저장은 네트워크 검증에 포함되지 않아요.

키보드만으로 작업할 수 있는지 확인하려면 `keyboardFlow`에 `press`와 `expectFocus` 단계를 적으세요. 요소가 나타날 때까지 `waitFor`로 기다릴 수 있어요. [대화상자](design-system/components/dialog/dialog.stories.tsx)와 [탭](design-system/components/tabs/tabs.stories.tsx) 예제를 참고하세요. 기본 설정에서 `--set full`은 Chromium과 설치된 Firefox·WebKit에서 각 흐름을 한국어와 영어로 실행해요. [시간 선택](design-system/components/time-field/time-field.stories.tsx)처럼 언어에 따라 표시 순서가 다르면 초점 순서도 각각 확인하세요. 빠진 조건은 보고서의 `notChecked`에서 확인하세요.

초점이 맞더라도 결과가 다를 수 있어요. `expectFocus`에 `expanded`, `checked`, `pressed`, `value`를 지정하면 펼침·선택·입력값까지 확인해요. `checked`와 `pressed`는 부분 선택인 `"mixed"`도 지원합니다. 상태 속성이 없는 경우와 `false`는 구분합니다. [ScrollArea](design-system/components/scroll-area/scroll-area.stories.tsx)의 `MaxHeight`처럼 Tab으로 들어가 End를 누른 뒤 `scrollEdge: "bottom"`으로 실제 도달 여부를 검사하세요. Home 다음에는 `"top"`을 사용하세요. 검사기가 직접 초점을 주거나 스크롤을 옮기지 않아요. 테스트 데이터에는 가상 값만 쓰세요.

Firefox에서 접근성 검사 도중 탭이 종료된다면 Playwright와 브라우저 버전을 함께 기록하세요. 이 저장소의 기준은 Playwright 1.66.0이에요. 의존성을 바꾼 뒤에는 `pnpm exec playwright install chromium firefox webkit`으로 브라우저도 맞추세요.

`immersive` 태그가 붙은 스토리(효과, 스크롤 장면)는 GPU 없이, CPU를 4배 느리게, 2배 해상도 화면에서, `<html data-motion="reduce">`로 동작을 줄인 상태에서도 그려 봐요. 효과 런타임을 읽어서 컴파일되지 않는 셰이더, 예산(컨텍스트, 패스, 픽셀, 비용) 초과, 선언보다 느린 등급, 동작 줄이기·화면 밖·일시정지에서도 계속 그리는 캔버스, 컨텍스트를 잃었을 때 포스터가 안 보이거나 다시 그리지 않는 캔버스, 비어 있는 효과, 효과 위 글자의 대비 부족(WCAG), 다른 출처로 보낸 요청을 알려 줘요. 이런 스토리마다 네 가지 조건에서 시간과 스크롤에 따른 정지 프레임을 모은 필름스트립을 `.pottery/verify/<스토리>/filmstrip.png`와 `filmstrip.json`으로 남겨요.

확인 단계, 메뉴, 저장 실패처럼 버튼을 눌러야 나오는 상태는 스토리의 `flow`로 검사해요. 그 상태까지 가는 단계를 적어 두면 돼요. 단계마다 역할과 접근 가능한 이름, 또는 레이블로 누를 곳을 찾아요. `verify`는 모든 조건에서 실제로 누르고 입력하면서 그 단계를 따라가요.

```tsx
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: sample({ en: "Actions for ORD-1207-0001", ko: "ORD-1207-0001 작업" }) } },
    { waitFor: { role: "menuitem", name: sample({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};
```

좁은 화면에서 대상이 접히면 `{ click: { role: "button", name: "정렬", reveal: { role: "button", name: "모든 열 보기" } } }`처럼 적으세요. 대상이 보이지 않을 때만 먼저 펼치고, 펼친 뒤에도 누를 수 없으면 실패해요.

쓸 수 있는 단계는 `click`, `fill`(`label`, `value`), `select`(`label`, `option`), `press`(키 하나), `waitFor`, `scroll`이에요. `{ scroll: { to: "bottom" } }`의 `to`에는 `"top"`, `"bottom"`, `{ y }`, `{ progress }`(스크롤 범위의 0~1), `{ role, name }`을 쓸 수 있어요. `by: "wheel"`이나 `"keyboard"`를 주면 실제 입력으로 스크롤하고, 화면이 움직이지 않으면 알려 줘요. `within: { role, name }`을 주면 페이지 대신 그 요소 안을 스크롤해요.

### 대시보드에서 고치기

미리보기의 해·달 버튼 옆에서 **라이트·다크 모드 비교**를 켜 보세요. 같은 스토리의 Props와 토큰 편집이 두 화면에 함께 반영돼요. 행 선택이나 메뉴 열기는 각 화면에서 따로 해 볼 수 있어요. [라이트·다크 디자인 기준](design-system/DARK-MODE.ko.md)에서 상태별 표현과 배경의 차이를 확인할 수 있어요.

[표면과 경계 기준](design-system/SURFACES.ko.md)에서 제목과 여백, 배경색, 선 한 겹, 그림자를 언제 쓰는지 확인하세요. 0.5.5에서는 Card와 Item의 `variant`를 명시해 기존 화면을 바꾸지 않고도 경계를 선택할 수 있어요.

좁은 화면에서는 목록의 정렬 기준을 펼쳐 바꾸고, 구성원 카드에서 바로 역할을 바꿀 수 있습니다. `list-page`의 `Tasks` 스토리는 업무 목록 예시입니다. 기존 프로젝트는 `pnpm exec pottery add list-page --dry-run`으로 로컬 수정과 공용 파일을 먼저 확인하세요. 테마 v1과 기본 설치 방식은 유지됩니다.

`pnpm pottery find --kind component "카드 하단 정렬" --lang ko --json`은 `CardGroup`의 가져오기 구문과 `role.when`에 선택 기준을 반환합니다. 등록된 표현과 일치할 때 해당 내보내기를 추천합니다. 긴 요청과 일부 낱말이 겹친 후보는 명세를 읽고 고르세요.

0.7.1 개발본에서는 `pnpm pottery info data-table --json --brief --spec --lang ko`로 역할과 사용자 결정 사항을 확인하세요. 템플릿 없이도 컴포넌트를 조합할 수 있습니다. [컴포넌트 편집기](docs/dashboard.md)에서 스타일과 상태를 바꿔 보고, 사용처와 토큰의 원래 정의를 확인할 수 있습니다. [표면과 글자, 조작 기준](design-system/FOUNDATIONS.ko.md)도 함께 보세요.

새 템플릿에서 `PageShell`의 `width="md"`와 `width="lg"`를 사용합니다. 기존 폭과 기본값은 그대로입니다. 직접 고친 PageShell은 `pnpm exec pottery add page-shell --dry-run`으로 변경점을 확인하고 두 폭을 먼저 반영하세요.

- `pnpm exec pottery info button --json --brief`로 Button의 Props와 스토리, 의존성만 좁혀 봅니다. 허용 참조와 실제 값이 필요하면 `--brief` 대신 `--values`를 사용하세요.
- 설정이 있는 프로젝트에서 `pnpm exec pottery add page-shell --minimal --dry-run --json`으로 호출부, 보류 이유와 후속 검사를 확인하세요. 반환된 revision을 `pnpm exec pottery add page-shell --minimal --expect <revision>`에 넣어 적용합니다. 계획이 달라지면 다시 검토하세요.
- 앱에 이미 `src/lib/utils.ts`가 있다면 첫 설치 전에 `components.libDir`을 `"src/pottery/lib"`로 지정하고 `@/`를 `src/`에 연결하세요. 기존 파일은 이동하지 않습니다.
- 신뢰하는 작업 폴더에서 `pnpm exec pottery recovery --json`으로 복구할 파일을 확인하세요. `pnpm exec pottery recovery --apply <id>`는 중단됐거나 마지막으로 완료된 컴포넌트 설치 또는 복사 한 건을 되돌립니다. 충돌이 하나라도 있으면 전체 복구를 보류합니다. `.pottery/cache/install`에는 변경 전 파일 내용이 있으므로 로컬에만 보관하세요. 패키지 매니저 작업과 스킬·테마 변경은 별도로 관리합니다.
- 기본 설치에는 예시가 포함됩니다. 최소 설치 후에는 `pnpm exec pottery add page-shell --examples`로 예시를 추가합니다. 수정한 파일의 병합은 직접 결정하고 프로젝트 타입 검사를 실행하세요.

이미 복사한 컴포넌트는 패키지만 올려도 바뀌지 않아요. `pnpm pottery add card item`으로 다시 가져오세요. 직접 고친 구현을 유지할 때는 해당 컴포넌트의 스토리와 설치 기록도 함께 유지해요. 새 변형을 쓰기 전에 `.pottery/base`의 원본과 팀이 수정한 부분을 비교하고 필요한 변경을 병합하세요.

템플릿을 업데이트할 때는 `pnpm exec pottery add list-page queue-page --dry-run --json`의 `items[].hold`를 확인하세요. 직접 고친 구현을 새 버전에서도 바꿨거나, 변경될 파일을 다른 설치 화면과 공유하면 관련 화면과 원본을 함께 보류합니다. 누락된 화면을 같은 명령에 포함하세요. 충돌이 있으면 팀 수정을 별도 패치로 보관하고 해당 파일만 검증된 원본으로 되돌려 업데이트한 뒤 수정을 다시 병합하세요. 프로젝트 타입 검사와 두 화면의 동작을 확인하세요. 일괄 `--overwrite`는 다른 수정까지 지울 수 있습니다.

기존 모듈에 새 코드가 쓰는 내보내기나 명시된 속성이 없어도 설치를 보류할 수 있습니다. 안내에 나온 파일과 호출부를 함께 확인하세요. `--as` 복사는 의존 파일을 먼저 확인하며, 쓰기에 실패하면 복사본과 의존 파일을 함께 복구합니다. 이때 `--overwrite`는 복사 대상에만 적용됩니다. 동적 호출과 프로젝트의 재내보내기는 타입 검사로 확인하세요.

**컴포넌트 → Button → Primary → Props**에서 속성을 바꾸고 항목별로 되돌려 보세요. 비교용 예시에 편집 가능한 다른 예시가 연결돼 있으면 바로 이동할 수 있어요. Props 변경은 미리보기에만 반영돼요. 실제 페이지의 JSX를 고칠 때는 **요소 선택**을 사용하세요.

**컴포넌트 → Stat → 토큰**에서 이름과 값 사이 간격을 조절해 보세요. 같은 스타일을 쓰는 컴포넌트와 관련 파일을 확인한 뒤 적용할 수 있어요. 한 곳의 배치만 바꾸려면 먼저 해당 요소의 `gap` 같은 Props를 확인하세요.

`system.package`로 설치한 프로젝트에서 테마를 처음 적용하면 `pottery/theme.json`과 `pottery/theme.css`를 만들고 전역 CSS에 가져오기 한 줄을 추가해요. 세 파일을 함께 커밋하세요. 설정을 직접 고치거나 패키지를 업그레이드한 뒤에는 `pnpm pottery tokens build`로 CSS를 다시 만들어요. `system.source`는 연결한 디자인 시스템 원본을 수정해요.

#### 페이지 테마

랜딩이나 캠페인 페이지에는 그 페이지만의 테마를 둘 수 있어요. `pottery/themes/summer-sale.json`에 바꿀 값만 적으세요.

```json
{
  "version": 1,
  "seeds": { "color": { "primary": "#7a1f5c" }, "font": { "sans": "Georgia, serif" } },
  "overrides": { "component.button.radius": "{radius.max}" }
}
```

`pnpm pottery tokens build`를 실행하고 페이지의 루트에 이름을 적어요.

```tsx
<main data-page-theme="summer-sale" className="bg-surface text-fg">…</main>
```

시드 하나를 바꾸면 호버와 눌림처럼 그 색을 따르는 값도 함께 계산해요. 테마는 그 요소 안과 거기서 여는 메뉴, 대화창에 적용돼요. 빌드는 `pottery/themes.css`와 가져오기 한 줄을 쓰고, 글자나 컨트롤, 초점 표시의 대비가 낮으면 멈춰요. 바탕에 색을 입히면 더 진한 브랜드 색이 필요할 때가 많아서, 기준을 넘는 가장 가까운 단계를 알려 줘요. 모드별로 다르게 쓰려면 `{ "light": "#fff7e6", "dark": "#1d1706" }`로 적으세요. 한 가지 모드로 고정하려면 파일에 `"scheme": "light"`를, 요소에 `data-color-scheme="light"`를 함께 적으세요. 화면 폭 기준과 컨테이너 너비는 사이트 전체의 값이라 페이지 테마에서 바꿀 수 없어요.

시스템 토큰을 다시 빌드하면 모든 화면에서 `text-7xl`, `py-24`, `bg-amber-400` 같은 Tailwind의 기본 단계도 쓸 수 있어요. 토큰에도 있는 이름은 토큰의 값을 따라요.

페이지 전체의 서체는 위처럼 `font.sans`로 바꿔요. 제목에만 다른 서체를 쓸 수도 있어요. `pnpm add @fontsource-variable/hahmlet`처럼 npm에서 설치하고, 페이지 파일에서 import한 뒤 테마에 이름을 적으세요.

```tsx
import "@fontsource-variable/hahmlet";
```

```json
{
  "version": 1,
  "overrides": {
    "font.display": "\"Hahmlet Variable\", serif",
    "font-weight.title": "500",
    "tracking.display": "-0.04em"
  }
}
```

`Heading`의 `display` 크기가 이 세 토큰을 써요. 적지 않으면 지금처럼 주변 글자와 같은 서체로 나와요. 한글 서체는 CSS가 크니 전역 스타일시트가 아니라 그 페이지에서 import하세요. 이름에 `-variable`이 없는 패키지는 보통 굵기만 들어와요. `@fontsource/gowun-batang/700.css`처럼 쓸 굵기를 import하지 않으면 브라우저가 억지로 굵게 그려요. Fontsource는 Google Fonts를 npm 패키지로 배포하므로 페이지가 다른 서버에서 글꼴을 받지 않아요. 제품 전체의 제목 서체와 자간, 굵기는 테마 화면에서 바꿔요.

테마 파일과 생성된 파일, 가져오기 줄을 함께 커밋하세요. 최신 상태인지는 `pnpm pottery tokens check`로 확인해요.

테마·Props·Drift 수정과 되돌리기를 저장할 때 파일이나 이력 기록에 실패하면 이번 변경을 복구해요. 그사이 직접 고친 파일은 보존하므로 오류에 표시된 파일을 확인하세요. 다른 대시보드에서 같은 프로젝트의 이력을 바꿨다면 이전 서버를 닫고 프로젝트를 다시 여세요.

**컴포넌트 → Data Table → AllSelected → 토큰**에서 셀 안쪽 여백을 바꿔 원본과 비교해 보세요. 셀 스타일을 바꾸면 Table에도 적용돼요. 공용 토큰을 바꾸면 그 토큰을 참조하는 모든 곳에 영향을 줘요. 적용하기 전에는 파일이 바뀌지 않아요.

`pnpm pottery dev`로 내 컴퓨터(127.0.0.1)에서 대시보드를 띄워요.

- **테마 편집**에서 토큰을 조절하며 미리 보고, 적용할 때 프로젝트나 연결한 디자인 시스템에 저장해요.
- **컴포넌트**와 **페이지**에서 스토리와 페이지를 데스크톱 너비나 실제 기기 크기로 볼 수 있어요. **요소 선택**을 켜고 요소를 누르면 해당 요소의 Props를 소스에서 바로 고칠 수 있어요.
- **Drift**는 디자인 시스템 규칙을 벗어난 곳과 수정 방법을 보여 줘요.
- **변경 사항**에서 대시보드가 수정한 파일을 비교하고 변경을 되돌릴 수 있어요.

더 자세한 내용은 [docs/dashboard.md](docs/dashboard.md)에 있어요(영어).

### 에이전트에게 스킬 주기

표에는 이 저장소의 스킬을 정리했다. `pottery init`은 설치한 CLI 버전에 포함된 스킬을 `.claude/skills`에 설치한다. 각 스킬에는 사람이 읽는 한국어판(`SKILL.ko.md`)이 있다.

| 스킬 | 종류 | 하는 일 |
| --- | --- | --- |
| `pottery` | 지식 | 공용 동작을 재사용하고 화면의 구성과 스타일은 자유롭게 정해요. 바뀐 화면에서 결과를 확인해요 |
| `pottery-direction` | 지식 | 화면의 의도와 구성을 잡고 초안을 확인해요. 정식 평가를 요청할 때만 여러 안과 기록이 필요해요 |
| `pottery-a11y` | 지식 | 꼭 지켜야 할 접근성 기준과, 각 기준을 무엇으로 확인하는지 알려 줘요: Drift, 토큰 빌드, `pottery verify`, 또는 사람 |
| `pottery-motion` | 지식 | 먼저 움직일 필요가 있는지 정해요. 모션 토큰과 Base UI의 시작·끝 스타일로 만들고, 느리게 돌려 보고 동작 줄이기에서도 확인해요 |
| `pottery-copy` | 지식 | 모든 문구를 디자인 시스템의 말투(`copy.json`)에 맞춰 한국어와 영어로 써요. 숫자와 조사는 `@/lib/format`과 `josa()`로 처리해요 |
| `pottery-immersive` | 지식 | 효과가 무엇을 위한 것인지 정하고 카탈로그 효과, 스크롤 장면, 페이지만의 그림을 쓴다. 비용이 페이지 예산 안에 드는지 확인하고 필름스트립에서 렌더링 결과를 살핀다 |
| `pottery-shape` | 절차 | 요청을 말로 된 브리프로 정리해요(할 일, 쓰는 사람, 브랜드와 내용과 참고 자료, 장소와 행동, 한계). 승인을 받을 때까지 기다려요 |
| `pottery-variants` | 절차 | 직접 고르고 싶을 때 써요. 방향을 정할 때는 첫 화면 셋을, 그다음에는 디자인 질문 하나를 놓고 시안을 스크린샷으로 비교해 보여 주고 선택을 기다려요 |
| `pottery-extend` | 절차 | 필요한 부품과 쓰임을 기록한다. 기존 부품 사용, 일회성 부품, 제품 안에서 공유하는 레시피, 디자인 시스템 변경 중에서 사용자가 고른다 |
| `pottery-build` | 절차 | 승인한 브리프, Figma 프레임, 이미지, 설명을 내용에 맞게 배치한 페이지로 만들어요. 레지스트리 컴포넌트와 토큰을 쓰고, 템플릿은 필요할 때 보는 예시예요 |
| `pottery-states` | 절차 | 정상 흐름에서 벗어난 상태를 하나씩, 현실적인 최악의 데이터로 스토리를 만들고 `pottery verify`로 확인해요 |
| `pottery-review` | 절차 | 먼저 페이지의 목적에 비춰 디자인을 보고, Drift, 접근성 기준, 문구, 렌더된 화면을 봐요. 가장 쉬운 방법부터 고치고, 고친 것·막힌 것·권하는 것·확인하지 못한 것으로 나눠 알려 줘요 |
| `pottery-flow` | 절차 | 열린 디자인 결정, 여러 단계의 작업, 공용 변경과 영향이 큰 동작을 독립 리뷰까지 진행한다. `.pottery/work/<작업>/`의 기록에서 이어 간다 |

지식 스킬은 에이전트가 하는 일과 맞을 때 자동으로 불러와요. 절차 스킬은 사람이나 에이전트가 직접 불러 쓰는 단계예요. `pottery skills list --json`으로 직접 편집했거나 누락된 파일을 확인하세요. `pottery skills update --dry-run --json`으로 설치할 파일과 건너뛰거나 제거할 파일을 먼저 보고 `pottery skills update`로 적용할 수 있어요. 등록된 폴더를 함께 갱신하고, 직접 수정한 파일은 그대로 둬요. 설치 중 파일이 바뀌면 작업을 멈추고 이번에 쓴 파일만 복구해요. 다른 에이전트에서 쓰려면 `pottery skills add --dir <그 에이전트의 스킬 폴더>`나 `npx skills add Aitopeople/Pottery`를 실행해 주세요.

한 화면에서 확정된 문구나 배치를 바꾸면 해당 언어와 좁은 화면에서 그 화면을 확인한다. 새 페이지는 빠진 업무 규칙을 확인한 뒤 만든다. 입력과 검사 대상, 조건이 같으면 만들기와 상태, 리뷰에서 같은 검사 결과를 쓸 수 있다.

전체 흐름에서는 사용자가 브리프를 승인하고 시안을 선택한 뒤 최종 리뷰에 답한다. 구체적인 요청은 브리프를, 디자인 선택이 끝난 요청은 시안을 건너뛸 수 있다. 브리프를 수정하면 사용자가 승인할 때까지 기다린다.

0.3.0에는 `pottery-variants`, `pottery-extend`, `pottery-flow`를 포함한다. 초기 환불 비교에서 흐름을 사용한 API 환산 비용은 생략했을 때의 2.45배로 제안값 1.5배를 넘었다. 최근 짝지어 실행한 두 결과 모두 독립 리뷰를 거쳤고 환불 사유 직접 입력을 지원했다. 한 쌍의 결과만으로 비용 절감을 판단하기는 어렵다. 실행별 결과와 한계는 [평가 기록](skills/evals/results/ledger.md)에 있다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `pottery init` | 디자인 시스템을 가져와요: 설정, `global.css`, 고른 컴포넌트(`--components`), 에이전트 스킬 |
| `pottery add <이름>` | 컴포넌트를 설치하거나, 페이지 템플릿을 페이지 폴더에 설치해요. 직접 고친 파일은 덮어쓰지 않아요 |
| `pottery add <이름> --as <새 이름>` | 컴포넌트 하나를 새 이름으로 복사해 일회성 컴포넌트의 출발점으로 삼아요. 복사본은 제품의 코드이고 `pottery.lock`에 기록하지 않아요 |
| `pottery build "<아이디어>"` | 맞는 템플릿이 있는지, 내용에 맞게 직접 배치할지 알려 줘요. 다음 후보, 맞지 않는 점, 없는 부품도 알려 줘요 |
| `pottery find <낱말>` | 컴포넌트, 토큰, 템플릿, 효과를 만들 때 쓰는 GLSL 조각을 낱말로 찾거나, 값으로 토큰을 찾아요(`--value 16px`) |
| `pottery info` | 프로젝트의 디자인 시스템 정보를 보여 줘요: 버전, 컴포넌트, 토큰 이름, 프로젝트에서 바꾼 단계까지 반영한 Drift 규칙(`--json`) |
| `pottery check` | Drift를 검사해요. 오류가 있으면 종료 코드 1을 내요 |
| `pottery verify [대상]` | 스토리와 페이지를 여러 기기 조건으로 띄우고, 깨지는 곳을 알려 줘요(`--changed`) |
| `pottery dev` | 127.0.0.1:4100에서 대시보드를 띄워요 |
| `pottery skills [list\|add\|update]` | CLI에 들어 있는 에이전트 스킬을 보거나 설치해요 |
| `pottery tokens build` | 패키지를 사용하는 프로젝트에서는 테마 CSS를 다시 만들어요. 디자인 시스템 저장소에서는 토큰 JSON, resolver, CSS를 만들어요. |
| `pottery tokens check` | 패키지 프로젝트의 저장된 테마를 파일 변경 없이 검사해요. 갱신할 파일이 있거나 대비 기준에 미달하면 실패로 종료해요. |
| `pottery registry build` | 컴포넌트와 템플릿을 레지스트리 파일로 빌드해요(디자인 시스템 저장소에서) |
| `pottery maturity [이름]` | 컴포넌트가 experimental → beta 기준을 지키는지 검사해요(디자인 시스템 저장소에서) |

모든 명령에 `--lang en|ko`와 `--help`를 쓸 수 있어요.

## 우리 팀 디자인 시스템 만들기

[`design-system`](design-system)을 새 저장소로 복사한 다음 토큰과 컴포넌트를 바꿔 주세요. 그리고 `pottery.config.ts`의 `system.source`(경로)나 `system.package`(패키지 이름)가 그 저장소를 가리키게 하면 돼요. `pottery tokens build`와 `pottery registry build`를 실행하면 `init`과 `add`로 설치할 수 있는 형태가 돼요. `pottery maturity`는 컴포넌트마다 [`design-system/MATURITY.ko.md`](design-system/MATURITY.ko.md)의 기준을 지키는지 검사해요.

## 언어

대시보드와 CLI는 영어와 한국어를 지원해요.

- 대시보드는 브라우저 언어를 따르고, 왼쪽 레일에서 바꿀 수 있어요.
- CLI는 `--lang`을 먼저 보고, 없으면 `POTTERY_LANG`, 그다음 시스템 언어를 따라요.
- 컴포넌트에 들어 있는 기본 문구는 영어예요. `labels` prop으로 바꿀 수 있어요.
- 스토리의 예시 문구는 `sample({ en, ko })`로 두 언어를 함께 써요. 미리보기는 지금 고른 언어로 보여 줘요.

자세한 내용은 [docs/components.md](docs/components.md)에 있어요(영어).

## 문서

| 문서 | 내용 |
| --- | --- |
| [docs/dashboard.md](docs/dashboard.md) | 대시보드 화면, 미리보기에서 props를 바로 고치는 방법(Inspect mode), 실제 사용 예 (영어) |
| [docs/composition.ko.md](docs/composition.ko.md) | Pottery가 일관되게 지키는 것, 페이지가 스스로 정하는 것, 이전 버전에서 옮기는 방법 |
| [docs/drift.md](docs/drift.md) | Drift 규칙 전체, 규칙마다 허용하는 것, 대신 쓸 값을 고르는 방법 (영어) |
| [docs/components.md](docs/components.md) | 두 언어로 쓰는 예시 문구, 기본 문구와 `labels`, 클래스를 덮어쓰는 대신 props를 쓰는 이유, 아이콘 (영어) |
| [design-system/templates/README.md](design-system/templates/README.md) | 페이지 템플릿 규칙: 폴더 구조, 레지스트리 항목, `content.ts`, `template.md` (영어) |
| [design-system/MATURITY.ko.md](design-system/MATURITY.ko.md) | 컴포넌트 성숙도 단계와 다음 단계로 올라가는 기준 |
| [CHANGELOG.md](CHANGELOG.md) | 버전마다 바뀐 내용 (영어) |

## 개발

| 경로 | 내용 |
| --- | --- |
| `packages/core` | 토큰 생성, Drift 엔진, 템플릿 추천, 레지스트리 빌드와 설치를 맡아요. CLI와 대시보드가 모두 이걸 써서 같은 결과를 내요 |
| `packages/cli` | `pottery` 명령 |
| `packages/dashboard` | 로컬 대시보드와 `pottery verify`의 렌더러 |
| `design-system` | 기본 디자인 시스템의 토큰 원본, 컴포넌트 106개(Base UI), 페이지 템플릿 21개, Drift 규칙, 기기 목록 |
| `skills` | CLI에 들어가는 에이전트 스킬과 한국어판, 스킬 효과를 재는 `evals` |
| `examples/order-table` | Vite + React + Tailwind v4로 만든 주문 운영 표예요. 처음 검증에 쓴 예제예요 |

Node 22.18 이상과 pnpm 12에서 이렇게 시작해요.

```bash
pnpm install
pnpm build
pnpm test
```

`pnpm build`는 원본 파일에서 로컬 레지스트리를 생성한다. 디자인 시스템 패키지에는 해당 버전의 레지스트리가 들어간다.

풀 리퀘스트 전에 돌릴 검사, 작업 규칙, 릴리스 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있어요(영어).

## 라이선스

MIT
