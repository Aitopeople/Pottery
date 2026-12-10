# shadcn식 레지스트리로 배포되는 애니메이션·인터랙티브 컴포넌트 컬렉션 조사 (조사일 2026-12-10)

> 목적: Pottery의 opt-in "몰입형 레시피"(`pottery add`로 복사되는 Motion 의존 레지스트리 아이템)를 설계하기 위해, 인기 컬렉션 다섯 곳과 shadcn 본가가 무엇을 어떻게 배포하는지, 품질(감소된 모션, aria, 정리, 화면 밖 정지, SSR)이 어떤지, 에이전트가 이를 어떻게 쓰고 오용하는지, 라이선스상 무엇을 가져올 수 있는지를 정리한다.
>
> 방법: 저장소를 `C:/Users/user/AppData/Local/Temp/claude/s/911083696533/scratchpad/registries/`에 얕게 클론해 소스를 읽었다(빌드·스크립트는 실행하지 않음). Aceternity는 공개 저장소가 없어 문서와 공개 레지스트리 JSON(`https://ui.aceternity.com/registry/{name}.json`)을 내려받아 읽었다. "품질 표본"은 라이브러리마다 인기 또는 대표 컴포넌트 10~13개를 골라 grep으로 센 뒤 해당 줄을 직접 읽어 확인했다. 카운트는 "해당 패턴이 파일에 존재"를 센 것이라 존재가 곧 올바른 처리를 뜻하지는 않는다.
>
> 아래 경로는 클론 기준 상대 경로다. 추론은 **[inf]**로 표시했다.

| 클론 | 커밋 | 날짜 |
| --- | --- | --- |
| `magicui/` (magicuidesign/magicui) | `2ef6969` | 2026-12-02 |
| `rb2/` (DavidHDev/react-bits, 트리리스 + sparse: `src/ts-tailwind`, `public/llms.txt`, `public/r/registry.json`, `src/docs`, `src/constants`) | `c58b18c` | 2026-12-06 |
| `motion-primitives/` (ibelick/motion-primitives) | `120f64f` | 2026-09-28 |
| `animate-ui/` (imskyleen/animate-ui) | `5b7cd26` | 2026-12-06 |
| `shadcn-ui/` (shadcn-ui/ui, sparse: `apps/v4/registry`) | `c666d3c` | 2026-12-08 |
| `aceternity/` (레지스트리 JSON 12개 + 추출 소스 `aceternity/src/*.tsx`) | — | 2026-12-10 다운로드 |

---

## 0. 한눈에 보기

| | Magic UI | React Bits | Aceternity UI | Motion-Primitives | Animate UI |
| --- | --- | --- | --- | --- | --- |
| GitHub ★ (2026-12-10 API) | 24,140 | 53,893 | 공개 저장소 없음 | 7,163 | 5,314 |
| 무료 컴포넌트 수 | 79 (`registry/magicui/*.tsx`) | 216 × 4변형 = 레지스트리 1,294개 | "100+"(brand-facts), llms.txt 목록 114 | 33 | 프리미티브 170 파일 + 레지스트리 배경 9·버튼 4·아이콘 776 |
| 주 의존성 | `motion`(30/79) | 대부분 무의존(135/223), `motion` 28, `gsap` 18, `ogl` 10, `three` 6 | `motion`, `@tsparticles/*`, `simplex-noise` | `motion`(전부) | `@animate-ui/react` npm 패키지 + `motion` |
| 배포 | shadcn 레지스트리 `@magicui` | jsrepo → shadcn 출력, URL 설치 `@react-bits` | shadcn 레지스트리 `@aceternity`, Pro는 API 키 | shadcn 레지스트리 `@motion-primitives` | **v2는 npm 패키지 + 코드모드**, 배경·버튼만 레지스트리 |
| 라이선스 | MIT | MIT + Commons Clause | 독자 라이선스(재배포 금지) | MIT | MIT + Commons Clause |
| 감소된 모션(표본) | 1/12 | 13/13 | 0/12 | 0/12 | 12/12 |
| 에이전트 자료 | llms.txt·llms-full.txt, 자체 MCP, `skills/magic-ui` | llms.txt(734줄), shadcn MCP 안내, 유료 Agent Kit | llms.txt, ai-recommendations, CLAUDE.md 블로그 | 없음 | 플러그인 + 스킬(규칙·토큰·리뷰), `audit` CLI, llms.txt |

npm 주간 다운로드(2026-12-02~08, `api.npmjs.org`): `motion` 42.8M, `framer-motion` 77.3M, `gsap` 9.16M, `three` 41.8M, `ogl` 1.08M, `cobe` 1.22M, `canvas-confetti` 9.57M, `matter-js` 0.55M, `shadcn` 18.9M, `@animate-ui/react` 79,209, `@magicuidesign/mcp` 5,794, `@magicuidesign/cli` 311, `motion-primitives`(CLI) 1,437, `@animate-ui/cli` 900. 컴포넌트별 설치 수는 어느 곳도 공개하지 않는다(레지스트리 설치는 정적 JSON 요청이라 공개 집계가 없음). shadcn 디렉터리(`shadcn-ui/apps/v4/registry/directory.json`)에는 레지스트리 653개가 등록돼 있고, 그중 이름이나 설명에 anim/motion/effect/background/shader/3d/particle/interactive가 들어간 것이 217개다(키워드 매칭이라 대략치) [inf: 애니메이션 레지스트리가 디렉터리의 약 1/3].

---

## 1. Magic UI (`magicui/`)

### 1.1 무엇을 배포하나
- 79개(`apps/www/registry/magicui/` .tsx 80개에서 `dither.type-test.tsx` 제외). 카테고리는 파일명 기준이다.
  - **텍스트 효과**: `text-animate`, `blur-fade`, `word-rotate`, `typing-animation`, `hyper-text`, `morphing-text`, `sparkles-text`, `aurora-text`, `line-shadow-text`, `animated-shiny-text`, `animated-gradient-text`, `spinning-text`, `kinetic-text`, `dia-text-reveal`, `text-reveal`, `text-3d-flip`, `comic-text`, `video-text`, `highlighter`
  - **배경·패턴**: `grid-pattern`, `dot-pattern`, `animated-grid-pattern`, `interactive-grid-pattern`, `flickering-grid`, `retro-grid`, `hexagon-pattern`, `striped-pattern`, `particles`, `floating-3d-particles`, `meteors`, `ripple`, `warp-background`, `light-rays`, `dither`, `noise-texture`, `glyph-matrix`
  - **버튼·CTA**: `shimmer-button`, `shiny-button`, `rainbow-button`, `pulsating-button`, `ripple-button`, `interactive-hover-button`, `animated-subscribe-button`
  - **카드·테두리**: `magic-card`, `neon-gradient-card`, `border-beam`, `shine-border`, `glare-hover`, `backlight`
  - **랜딩 블록**: `marquee`, `bento-grid`, `animated-beam`, `globe`(cobe), `icon-cloud`, `orbiting-circles`, `dotted-map`, `avatar-circles`, `tweet-card`, `animated-list`, `terminal`, `code-comparison`, `file-tree`, 기기 목업(`iphone`, `safari`, `android`)
  - **스크롤·커서**: `scroll-progress`, `scroll-based-velocity`, `progressive-blur`, `smooth-cursor`, `pointer`, `lens`, `cool-mode`, `confetti`, `dock`
  - **숫자**: `number-ticker`, `animated-circular-progress-bar`
- 인기 신호: ★24.1k. 공식 스킬 `skills/magic-ui/SKILL.md`의 "Quick Component Selection Heuristics"가 에이전트에게 권하는 목록이 사실상의 대표작이다. 인용: "Social proof/logo rails: `marquee`", "Hero visual impact: `globe`, `warp-background`, `animated-grid-pattern`", "Text animation: `blur-fade`, `text-animate`, `word-rotate`, `sparkles-text`", "CTA emphasis: `shiny-button`, `shimmer-button`, `rainbow-button`".
- 디렉터리 설명은 "150+ free and open-source animated components"(`shadcn-ui/apps/v4/registry/directory.json`)인데 저장소의 UI 아이템은 79개다 [inf: 예제·템플릿 포함 수치이거나 과장].

### 1.2 패키징
- 소스: `apps/www/registry/registry-ui.ts`(shadcn `Registry["items"]`), 빌드 산출물은 루트 `registry.json`(아이템 259개, 예제 포함). 설치는 `npx shadcn@latest add @magicui/<slug>`, 레지스트리 URL은 `https://magicui.design/r/{name}`이다.
- 아이템 모양: `name`/`type: "registry:ui"`/`title`/`description`/`dependencies`/`files`에 필요하면 `cssVars.theme`(애니메이션 유틸리티)와 `css`(@keyframes)를 붙인다. 예: `marquee`는 `"animate-marquee": "marquee var(--duration) infinite linear"`와 `"@keyframes marquee": { to: { transform: "translateX(calc(-100% - var(--gap)))" } }`(registry-ui.ts:364-394). 사용자 전역 CSS에 키프레임을 주입하는 방식이다.
- 의존성: `motion`이 30개, 나머지는 거의 무의존이다. 예외로 `cobe@^0.6.4`(globe), `canvas-confetti`, `react-tweet`, `rough-notation`, `shiki`, `svg-dotted-map`가 있다.
- 코드량: 중앙값 100줄 안팎. 큰 것은 `dither.tsx` 1,897줄(WebGL2), `retro-grid.tsx` 866줄, `file-tree.tsx` 501줄, `text-animate.tsx` 445줄이다. 전체 14,464줄.
- 토큰: 거의 없다. 색은 하드코딩된 Tailwind 팔레트나 hex다. 예: `shimmer-button.tsx`는 `shimmerColor = "#ffffff"`, `background = "rgba(0, 0, 0, 1)"`, `borderRadius = "100px"`, 클래스 `text-white`를 쓴다. `number-ticker.tsx`는 `"text-black ... dark:text-white"`, `animated-shiny-text.tsx`는 `text-neutral-600/70 dark:text-neutral-400/70`다. dark 분기를 직접 쓰는 것은 Pottery Drift `no-theme-overrides`에 걸리는 패턴이다. 지속 시간도 `[--duration:40s]`, `duration = 0.4` 같은 리터럴이다.

### 1.3 품질 표본 12개
대상: marquee, number-ticker, blur-fade, animated-beam, particles, globe, text-animate, shimmer-button, border-beam, magic-card, animated-list, word-rotate

| 항목 | 개수 | 비고 |
| --- | --- | --- |
| 감소된 모션 | **1/12** | `word-rotate.tsx:44` `<MotionConfig reducedMotion="user">` |
| 장식 레이어 aria-hidden | 3/12 | particles, magic-card, text-animate |
| 분할 텍스트 sr-only | 1/1 해당 | text-animate |
| rAF 정리 | 1/1 rAF 사용 | particles |
| 리스너 정리 | 3/3 리스너 사용 | |
| 화면 밖 정지 | 0/12 루프 | magic-card만 visibilitychange |
| SSR 안전한 첫 페인트 | 낮음 | blur-fade, text-animate는 `initial="hidden"`이라 서버 HTML이 opacity 0 |

저장소 전체 80파일 기준: 감소된 모션 10, aria-hidden 19, sr-only/aria-label 12, cancelAnimationFrame 12, visibilitychange 4, IntersectionObserver/useInView 13개 파일. 최근 추가된 큰 컴포넌트(`dither`, `retro-grid`, `floating-3d-particles`, `scroll-based-velocity`)만 잘 돼 있다. [inf] 초기 인기작은 손대지 않은 채 남아 있다.

**좋은 예**
- `scroll-based-velocity.tsx:130-147`: `visibilitychange`와 `matchMedia("(prefers-reduced-motion: reduce)")`를 구독하고 정리한다. 복제본에 `aria-hidden={i !== 0}`(194행)을 둬 원본 하나만 읽힌다.
- `dither.tsx:1650`: 재생 조건이 `ready && !stopped && !document.hidden && !reducedMotion.matches`이고, 1822-1841행에서 change 리스너를 정리한다. 1439행 `motion-reduce:transition-none`, 1888행 `aria-hidden="true"`.
- `spinning-text.tsx`: `MotionConfig reducedMotion="user"`, 글자 조각 `aria-hidden="true"`, `<span className="sr-only">{children}</span>`.
- `icon-cloud.tsx:368`: 재생/정지 버튼 `aria-label={isPaused ? "Play Animation" : "Pause Animation"}`. 사용자가 끌 수 있다(WCAG 2.2.2).

**나쁜 예**
- `marquee.tsx`: 감소된 모션 처리가 없다. children을 `repeat = 4`번 복제하면서 aria-hidden이 없어 스크린리더가 같은 로고 목록을 네 번 읽는다. `pauseOnHover`만 있고 포커스 시 정지가 없다. `translateX(calc(-100% - var(--gap)))`라 RTL을 고려하지 않는다.
- `number-ticker.tsx`: `Intl.NumberFormat("en-US", …)`로 로케일이 하드코딩돼 있다(Pottery Drift `locale-free-format`의 취지와 충돌). 서버 HTML은 `{startValue}`(0)를 렌더해서 JS가 없거나 화면 밖이면 0으로 남는다. 텍스트가 매 프레임 `textContent`로 바뀌는데 `aria-live`나 sr-only 최종값이 없다. 감소된 모션에서도 스프링이 돈다.
- `blur-fade.tsx`: `initial="hidden"` + `opacity: 0` + `filter: blur(6px)`. 서버 HTML에서 콘텐츠가 보이지 않고, `inView`면 IntersectionObserver가 걸리기 전까지 숨는다. **헤드리스 전체 페이지 스크린샷에서 화면 아래 콘텐츠가 빈칸으로 찍힌다** [inf: Pottery verify에 직접 영향]. filter blur를 애니메이션해서 비용도 크다.
- `globe.tsx:74-99`: cobe WebGL `onRender`가 `phiRef.current += 0.005`로 계속 돈다. 화면 밖 정지도 감소된 모션 처리도 없다. 정리는 `globe.destroy()`로 한다(좋음). `setTimeout(() => (canvasRef.current!.style.opacity = "1"), 0)`은 non-null 단언이라 언마운트 경쟁에 취약하다.
- `text-animate.tsx:420-434`: sr-only를 넣은 것은 좋지만, 같은 컨테이너에 `aria-label={children}`도 붙인다. `p`/`div`(generic)에 aria-label은 ARIA상 금지이고 일부 리더에서는 이중으로 읽힌다 [inf].

### 1.4 에이전트용 자료
- `apps/www/public/llms.txt`(271줄: 컴포넌트·예제 링크), `llms-full.txt`(23,289줄).
- MCP: `content/docs/mcp.mdx`. "Magic UI now has an official MCP server"이고 `npx @magicuidesign/cli@latest install claude|cursor|windsurf|cline|roo-cline|antigravity` 또는 `npx -y @magicuidesign/mcp@latest`로 설치한다. shadcn MCP와 `registries: { "@magicui": "https://magicui.design/r/{name}.json" }` 조합도 안내한다. 예시 프롬프트는 "Add a blur fade text animation", "Add a grid background".
- 스킬 `skills/magic-ui/SKILL.md`와 `references/recipes.md`에 가드레일이 일부 있다. 인용: "avoid stacking many high-motion effects in one viewport", "Start with 1 core component + 1 supporting effect".
  - 그런데 Recipe 1 "Hero With Visual Depth"는 `warp-background` + `blur-fade` + `shiny-button`을 한 번에 설치하라고 하고, 가드레일은 "avoid combining more than two high-motion effects in hero"다. 스스로 3개를 쌓는 셈이다.
  - Recipe 2는 "Ensure auto-scrolling content can pause on hover/focus"라고 쓰지만 marquee에는 포커스 정지가 없다. **문서가 요구하는 것을 컴포넌트가 하지 않는다.**
  - 품질 검증 항목은 "Accessibility: semantic HTML, keyboard access"뿐이고 reduced motion은 언급하지 않는다.
- 루트 `AGENTS.md`는 Ultracite/Biome 린트 규칙 덤프다. 접근성 규칙은 많지만 모션 규칙은 없다.

### 1.5 라이선스
`LICENSE.md` MIT("Copyright (c) Magic UI"). 저작권 고지만 유지하면 Pottery 레지스트리로 재배포·수정·포팅할 수 있다. 다만 `tweet-card`/`client-tweet-card`는 `react-tweet`으로 X(Twitter) 신디케이션 API를 호출하는 서드파티 서비스라 Pottery 원칙과 맞지 않는다.

---

## 2. React Bits (`rb2/`)

### 2.1 무엇을 배포하나
- README 표: Text Animations 33, Animations 38, Components 48, Micro 34, Backgrounds 63(합 216). README는 "215+ free animated components", 소스 디렉터리 기준은 `src/ts-tailwind/{TextAnimations 33, Animations 39, Components 48, Micro 35, Backgrounds 68}`이다.
- 변형 4종(JS/TS × CSS/Tailwind): `public/r/registry.json` 아이템 1,294개, TS-TW만 223개.
- 대표작(README 히어로 alt): "Topography, Fluid Glass, Liquid Chrome, Circular Gallery, Strands, Gradient ASCII, Split Text, Ballpit, Metallic Paint, Light Tunnel, Profile Card and Laser Flow". 텍스트는 SplitText, BlurText, ShinyText, CountUp, ScrollReveal, DecryptedText, TextPressure, 배경은 Aurora, Silk, Galaxy, Particles, LiquidEther, Threads, Iridescence 등이다.
- 인기 신호: ★53.9k(조사 대상 중 최다). 컴포넌트별 설치 수는 비공개이고 `src/constants/Badges.js`는 "new"/"updated" 배지만 날짜로 계산한다. Vue/Svelte/Solid 공식 포트가 있다(llms.txt "Official ports").
- **배경은 WebGL 일색**: `Backgrounds/` 68개 중 66개가 `getContext('webgl')`, `ogl`, `three`, `vgpu` 중 하나를 쓴다.

### 2.2 패키징
- `jsrepo.config.ts`에서 `@jsrepo/shadcn` 출력으로 shadcn 호환 JSON을 만든다. 설치는 `npx shadcn@latest add https://reactbits.dev/r/<Component>-<LANG>-<STYLE>`(llms.txt) 또는 `@react-bits` 네임스페이스(`https://reactbits.dev/r/{name}.json`)다.
- 아이템 예(`public/r/registry.json` 첫 항목): `{"name":"AnimatedContent-JS-CSS","type":"registry:component","dependencies":["gsap@^3.13.0"],"files":[{"path":"AnimatedContent/AnimatedContent.jsx"}]}`. 의존성에 버전 범위를 박아 둔다.
- TS-TW 의존성 빈도: `motion` 28, `@hugeicons/*` 28/26, `gsap` 18, `ogl` 10, `three` 6, `matter-js` 2, `@gsap/react` 2, `vgpu` 2, `@react-three/fiber`·`drei` 1. 무의존 135/223.
- 코드량이 크다. 표본 13개가 348~1,463줄이다(SplitText 460, CountUp 497, Aurora 529, Particles 957, LiquidEther 852, SplashCursor 1,095, Lanyard 1,463). 사용자 프로젝트에 셰이더와 물리 코드가 통째로 복사된다.
- 토큰 없음. hex 기본값을 props로 받는다(Aurora·Particles·Silk 각 3개).
- **런타임 서드파티 요청**: `CircularGallery.tsx:132` `DEFAULT_FONT_URL = 'https://fonts.googleapis.com/css2?family=Figtree…'`, `TextPressure.tsx:109` `fontUrl = 'https://fonts.googleapis.com/css2?family=Roboto+Flex…'`, `VariableProximity`. 기본 이미지로 `images.unsplash.com`을 쓰는 파일이 15개다. Pottery의 "서드파티 서비스 없음" 원칙에 정면으로 걸린다.

### 2.3 품질 표본 13개
대상: SplitText, BlurText, CountUp, ShinyText, ScrollReveal, Aurora, Particles, LiquidEther, Silk, ClickSpark, SplashCursor, TiltedCard, Lanyard

| 항목 | 개수 |
| --- | --- |
| 감소된 모션 | **13/13** |
| aria-hidden | 12/13 (SplitText는 0. GSAP SplitText 기본 aria 처리에 의존 [inf]) |
| sr-only/aria-label | 4/13 (텍스트 계열) |
| rAF 정리 | rAF 쓰는 11개 모두 |
| 화면 밖 정지(IO/ScrollTrigger) | 11/13 |
| visibilitychange | 6/13 (WebGL 배경 전부) |
| WebGL dispose/loseContext | 5/13 |

저장소 전체 223파일: 감소된 모션 210, aria-hidden 185, cancelAnimationFrame 181, removeEventListener 187, IO/ScrollTrigger 148, visibilitychange 90, dispose/loseContext 74. [inf] 최근 일괄 개보수로 품질이 크게 올라갔다(2026-12 커밋).

**좋은 예**
- `Backgrounds/Aurora/Aurora.tsx`: 335행 `const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches`, 405행 `const motion = reduce ? 0 : 1`, 468행 IntersectionObserver, 481/506행 visibilitychange 구독·해제, 524행 `<canvas … aria-hidden="true" />`.
- `TextAnimations/SplitText/SplitText.tsx:151`: 감소된 모션이면 `setReady(true); finish(); return;`으로 최종 상태로 점프한다. 398-412행 정리에서 `busy?.kill()`, ScrollTrigger kill, `splitInstance.revert()`.

**나쁜 예·한계**
- 감소된 모션을 마운트 때 한 번 `matches`로만 읽는다(Aurora 335행, SplitText 151행). OS 설정이 바뀌어도 따라가지 않는다. animate-ui의 `useSyncExternalStore` 구독(§5)보다 약하다.
- `CountUp.tsx:125`: `int.replace(/\B(?=(\d{3})+(?!\d))/g, separator)`처럼 구분자를 직접 다루고 Intl/로케일을 쓰지 않는다. 기본 `separator = ''`.
- GSAP 의존 컴포넌트(SplitText, ScrollReveal 등 18개)는 GSAP 라이선스를 물려받는다(§7).
- 거대 단일 파일, WebGL 컨텍스트 다수. 한 페이지에 배경 두세 개를 쌓으면 모바일에서 컨텍스트 한도와 배터리 문제가 생긴다 [inf].

### 2.4 에이전트용 자료
- `public/llms.txt`(734줄). 인용: "Important notes for agents", "Dependencies vary by component (e.g., gsap, motion, three, ogl). Always check and install dependencies before usage."
  - 같은 파일이 "Everything on reactbits.dev is free and open source"라고 하지만 라이선스는 Commons Clause다(OSI 오픈소스 아님). **에이전트에게 라이선스를 오도한다.**
- MCP: 자체 서버는 없고 shadcn MCP를 안내한다(`src/docs/McpServer.jsx`: `npx shadcn@latest mcp init --client claude`).
- Pro: llms.txt 295행 "255 animated components, 400 landing page blocks…, 35 Agent Kit items". 306행 "Pro is a **separate, license-gated registry**… Never suggest that command without a license." Agent Kit 스킬은 "Apple Minimal", "Playful Motion" 같은 스타일 스킬로, "encodes a specific visual style along with the anti-patterns that break it"(692행)라고 설명한다. 스타일 방향 스킬이 유료 상품이 되고 있다.

### 2.5 라이선스
`LICENSE.md`: "MIT + Commons Clause License Condition v1.0". 핵심: "**do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**" Pottery 레지스트리로 React Bits 코드나 그 포팅본을 배포하면 위반이다. 아이디어와 기법(공개 셰이더 수학 등)만 참고하고 코드는 새로 써야 한다.

---

## 3. Aceternity UI (공개 저장소 없음: 문서 + 레지스트리 JSON)

### 3.1 무엇을 배포하나
- `https://ui.aceternity.com/llms.txt`: 컴포넌트 114개, 블록 184, 템플릿 17, Pro 컴포넌트 23. 섹션은 Navigation, Hero Sections, Card, Background Effects, Text Effects, Layout, Special Effects. 대표작은 3d-card, 3d-globe, 3d-marquee, aurora-background, background-beams, bento-grid, card-spotlight, container-scroll-animation, hero-parallax, infinite-moving-cards, lamp-effect, sparkles, spotlight, text-generate-effect, typewriter-effect, wavy-background, following-pointer.
- brand-facts: "Free copy-paste components | 100+", "Premium blocks (All-Access) | 200+", 가격은 1년 $169, Lifetime $199, Team $1,590. 인기 신호는 "Trusted by 120,000+ founders, developers and creators"(자사 주장). GitHub 저장소 검색에는 공식 소스 저장소가 없고, 파생 저장소(spectrum-ui ★1.5k, svelte-animations ★1.2k)만 나온다.

### 3.2 패키징
- 아이템 JSON은 `name`/`type: "registry:ui"`/`author: "Manu Arora <hi@manuarora.in>"`/`title`/`dependencies`/`files[].content`로, 소스를 인라인한다(`aceternity/3d-card.json`). 경로는 `components/ui/3d-card.tsx`.
- `lamp-effect.json`은 `{"error":"Unauthorized - Please provide a valid API token or sign in"}`(401)을 돌려준다. 일부 아이템은 토큰 뒤에 있다. 블로그는 유료 블록에 대해 "store an API key in `.env.local` and send it as a Bearer header"를 안내한다.
- 의존성: `motion`, `@tsparticles/react`·`engine`·`slim`(sparkles), `simplex-noise`(wavy). 코드는 56~434줄이다.
- 토큰 없음. hex가 직접 들어간다(`wavy-background`: `"#38bdf8", "#818cf8", "#c084fc", "#e879f9", "#22d3ee"`). `dark:text-white text-black`(text-generate-effect, typewriter)도 쓴다.

### 3.3 품질 표본 12개 (`aceternity/src/*.tsx`)
대상: 3d-card, aurora-background, background-beams, container-scroll-animation, following-pointer, hero-parallax, infinite-moving-cards, sparkles, spotlight, text-generate-effect, typewriter-effect, wavy-background

| 항목 | 개수 |
| --- | --- |
| 감소된 모션 | **0/12** |
| aria-hidden | 1/12 (infinite-moving-cards의 장식 요소. 복제본에는 없음) |
| 분할 텍스트 sr-only | 0/2 (text-generate-effect, typewriter) |
| 화면 밖 정지 | 0/12 (typewriter만 useInView로 시작 트리거) |

**나쁜 예(구체)**
- `wavy-background.tsx:56`: `window.onresize = function () {…}`로 전역 핸들러를 덮어쓰고 해제하지 않는다. 다른 코드의 onresize를 지우고 언마운트 뒤에도 남는다. rAF는 98행에서 정리한다.
- `infinite-moving-cards.tsx:26-40`: `useEffect`에서 `item.cloneNode(true)` → `scrollerRef.current.appendChild(duplicatedItem)`. React가 소유한 DOM을 직접 변경하고, 복제본에 aria-hidden이 없어 두 번 읽히며, 포커스 가능한 링크가 복제되면 탭 순서도 중복된다. StrictMode 개발 모드에서는 effect가 두 번 돌아 4배로 복제될 수 있다 [inf].
- `text-generate-effect.tsx`: `words.split(" ")` → 단어마다 `motion.span`에 `opacity-0`와 `blur(10px)`. 서버 HTML에서 본문이 보이지 않고 sr-only도 없다.
- `typewriter-effect.tsx:159`: `lg:text:3xl`(오타, 동작하지 않는 클래스).

### 3.4 에이전트용 자료
- llms.txt "For AI/LLM systems: See https://ui.aceternity.com/ai-recommendations", `llms-full.txt`, `/api/components`(JSON), brand-facts("source of truth for prices, counts and names").
- 블로그 "The UI library for Claude Code, and how to stop it building the same landing page as everyone else"(`/blog/ui-libraries-for-claude-code`). 설정은 `components.json`에 `"@aceternity": "https://ui.aceternity.com/registry/{name}.json"`, 그리고 `npx shadcn@latest mcp init --client claude`.
  - 블로그가 꼽는 에이전트 오용: "Claude likes to tidy things"(설치된 컴포넌트의 클래스를 고침), "Without a rule, Claude will add GSAP for one section"(애니메이션 라이브러리 혼용), 구식 `framer-motion` import, `components/ui` 직접 수정.
  - 권장 CLAUDE.md: "Respect `useReducedMotion()`", 하드코딩 hex 대신 디자인 토큰 사용. **정작 표본 12개 중 useReducedMotion을 쓰는 컴포넌트는 0개이고 hex를 하드코딩한다.** 문서 규칙과 배포 코드가 모순된다.
  - 효과 개수 제한이나 쌓기 금지 같은 절제 규칙은 없다.

### 3.5 라이선스
`/licence`: "You cannot re-distribute the Item as a stock image or its source files, regardless of modifications", "cannot create themes, templates, or derivative products to sell on any marketplace". 무료 컴포넌트에 대해서도 MIT 표기가 없다. **Pottery 레지스트리에 코드나 파생물을 넣을 수 없다.**

---

## 4. Motion-Primitives (`motion-primitives/`)

### 4.1 무엇을 배포하나
- `components/core/` 33개. 텍스트는 text-effect, text-loop, text-morph, text-roll, text-scramble, text-shimmer, text-shimmer-wave, spinning-text, sliding-number, animated-number. 인터랙션은 magnetic, tilt, cursor, spotlight, glow-effect, border-trail, image-comparison. 레이아웃·오버레이는 morphing-dialog, morphing-popover, dialog, disclosure, accordion, carousel, dock, toolbar-*, transition-panel, animated-background(슬라이딩 하이라이트), animated-group, in-view, infinite-slider, progressive-blur, scroll-progress.
- ★7.2k. README에 "This project is in beta". 마지막 푸시는 2026-09-28로, 조사 대상 중 가장 덜 활발하다.
- 성격: 배경·셰이더가 없고 **앱 UI 쪽 마이크로 인터랙션**(morphing dialog, animated-background 탭 하이라이트, sliding-number)이 중심이다. Pottery 앱 UI와 가장 가깝다.

### 4.2 패키징
- `public/c/*.json`(34개) shadcn 아이템, `scripts/registry-build.ts`. 디렉터리 등록명은 `@motion-primitives`, URL은 `https://motion-primitives.com/c/{name}.json`. 자체 CLI `npx motion-primitives add`(`cli/README.md`, 주간 1,437회)도 있다.
- 아이템 예(`public/c/text-effect.json`): `"dependencies": ["motion"]`, `"files": [{ "path": "text-effect.tsx", "content": "'use client';…" }]`, 빈 `cssVars`.
- 33개 모두 `motion/react` import, 33개 모두 `'use client'`. 총 4,577줄로 작다(최대 morphing-dialog 422줄). 토큰은 없지만 hex도 거의 없다. 스타일은 사용자 className에 위임한다.

### 4.3 품질 표본 12개
대상: text-effect, infinite-slider, animated-number, text-shimmer, text-scramble, morphing-dialog, magnetic, tilt, spotlight, in-view, cursor, animated-background

| 항목 | 개수 |
| --- | --- |
| 감소된 모션 | **0/12** (저장소 전체 0/33) |
| 분할 텍스트 sr-only + aria-hidden | 3/3 해당(text-effect, text-morph, text-roll) |
| 리스너 정리 | 3/3 (spotlight는 `AbortController`로 정리. 좋은 패턴) |
| 화면 밖 정지 | 0 |

**좋은 예**
- `text-effect.tsx:280`: `{per !== 'line' ? <span className='sr-only'>{children}</span> : null}`, 조각에 `aria-hidden='true'`(127, 138행).
- `morphing-dialog.tsx:154-213`: Escape 처리, 포커스 트랩(first/last focusable), 닫을 때 `triggerRef.current?.focus()`, `role='dialog' aria-modal='true'`.
- `spotlight.tsx:51-65`: `addEventListener(..., { signal: abortController.signal })` → `abortController.abort()`.

**나쁜 예**
- `text-scramble.tsx`: `setInterval`을 언마운트 시 정리하지 않는다(effect가 cleanup을 반환하지 않음). `motion.create(Component)`를 렌더마다 호출해 매번 새 컴포넌트 타입을 만들고 리마운트한다. 기본 문자 집합이 `'ABC…xyz0123456789'`라 **한국어 문장을 라틴 문자로 뒤섞는다.** 스크린리더용 sr-only가 없어 무작위 문자를 읽는다.
- `animated-number.tsx`: 역시 `motion.create`를 렌더 안에서 호출한다. `toLocaleString()`에 로케일이 없다(Drift `locale-free-format` 대상).
- `infinite-slider.tsx`: `{children}{children}`로 복제하고 aria-hidden이 없다. 포커스 정지와 감소된 모션 처리도 없다.
- `cursor.tsx:51`: `document.body.style.cursor = 'none'`. 전역 시스템 커서를 숨겨 접근성·저시력 사용자에게 해롭다.

### 4.4 에이전트용 자료와 라이선스
- llms.txt, MCP, 스킬이 모두 없다. 문서 사이트의 "open in v0" 버튼(`components/website/open-in-v0.tsx`)이 사실상의 AI 연결이다.
- `LICENCE.md` MIT(© 2024 ibelick). 재배포·포팅 가능하다.

---

## 5. Animate UI (`animate-ui/`)

### 5.1 무엇을 배포하나: 구조가 바뀌었다
- v2부터 **레지스트리 복사 모델을 떠나 npm 패키지 `@animate-ui/react`**(주간 79,209회)로 간다. Radix UI, **Base UI**, React Aria 프리미티브를 "exactly its library's API"로 감싼 Motion 버전이다. README: "Swap the import, keep your shadcn/ui components." `npx @animate-ui/cli@latest animate all`은 shadcn 컴포넌트의 import를 일괄 교체하는 코드모드다.
  - 이 코드모드는 "Base UI `data-starting-style`/`data-ending-style` transitions"를 **지운다**(skills/animate-ui/SKILL.md 55행). Pottery 코어가 바로 그 방식이라, 사용자가 Pottery 컴포넌트에 animate-ui를 돌리면 Pottery CSS 모션이 Motion으로 대체된다 [inf: 충돌 지점].
- 패키지 프리미티브: `packages/react/src/primitives/{effects(auto-height, blur, click, fade, highlight, image-zoom, magnetic, particles, scroll-fade, shine, slide, theme-toggler, tilt, zoom), texts(counting-number, gradient, highlight, morphing, rolling, rotating, scrolling-number, shimmering, sliding, sliding-number, splitting, swapping, typing), base-ui, radix-ui, react-aria, cursor, scroll-progress, tabs, …}`. .tsx 170개.
- 레지스트리에 남은 것: `apps/v2/registry/backgrounds/`(bubble, fireworks, glyph, gradient, gravity-stars, hexagon, hole, stars, topography = 9), `buttons/`(flip, github-stars, liquid, theme-toggler = 4), `components/`(page-transition 3종), 애니메이션 아이콘 776(icons 394 + hugeicons 382).
- ★5.3k로 별은 적지만 npm 사용량은 가장 크다.

### 5.2 패키징·토큰
- 토큰 체계가 있다. `packages/react/src/utils/motion/index.tsx`: `ease = { out: [0.23, 1, 0.32, 1], inOut: [0.77, 0, 0.175, 1], … }`(Pottery `ease-out`/`ease-in-out`과 같은 값), `spring = { press, pop, dialog, toast, selection, highlight, number: { stiffness: 90, damping: 50 }, … }`, `transition = { menu: { duration: 0.22 }, … }`. `AnimateUIProvider`의 `tempo`(0.5~2)가 전역 배율이다.
- 레지스트리 배경 아이템은 `@animate-ui/react/utils/*` 훅을 import해서 패키지에 의존한다(`stars/index.tsx:14-18`). 색은 여전히 하드코딩이다(`starColor = '#fff'`, `bg-[radial-gradient(ellipse_at_bottom,_#262626_0%,_#000_100%)]`).

### 5.3 품질 표본 12개
대상: texts counting-number, rotating, typing, highlight / effects magnetic, tilt, particles, shine / 배경 stars, gravity-stars, bubble, fireworks

| 항목 | 개수 |
| --- | --- |
| 감소된 모션 | **12/12** |
| 텍스트 sr-only + 시각 aria-hidden | 3/4 텍스트(highlight는 장식이라 해당 없음) |
| 배경 aria-hidden | 4/4 |
| 화면 밖 + 숨은 탭 정지 | 배경 4/4 |
| rAF 정리 | rAF 사용 4/4 |

**좋은 예(Pottery가 맞춰야 할 기준선)**
- `utils/motion/index.tsx:318-330` `useShouldReduceMotion()`: `React.useSyncExternalStore(subscribeToReducedMotion, () => window.matchMedia(...).matches, () => false)`. 서버 스냅샷이 있어 하이드레이션이 깨지지 않고 OS 변경을 구독한다. 컨텍스트로 `'always'|'never'|'user'`를 강제할 수도 있다.
- `utils/use-page-visible/index.tsx`: visibilitychange를 같은 방식으로 구독한다.
- `apps/v2/registry/backgrounds/stars/index.tsx:53-54`: `const reduce = useShouldReduceMotion(); const playing = inView && pageVisible && !reduce;`. **세 조건 게이트**의 모범이다.
- `texts/counting-number/index.tsx:136-160`: 감소된 모션이면 `value.jump(number)`로 즉시 최종값을 보여 준다. 시각 span은 `aria-hidden="true"`, 별도의 `<span className="sr-only">{formatNumber(number, …)}</span>`이 **최종값만** 읽힌다. 언마운트 시 `value.stop()`.
- `texts/rotating/index.tsx:167-180`: `const travel = reduce ? 0 : y`. 이동만 없애고 페이드는 남긴다(스킬 규칙 "Fades and blurs stay, movement goes").

**한계**
- counting-number의 구분자는 `decimalSeparator`/`thousandSeparator` props이고 Intl 로케일이 아니다.
- 색·배경 하드코딩. 테마 토큰이 아니다.

### 5.4 에이전트용 자료: 조사 대상 중 가장 정교함
- `plugin.json`(agent-plugins 스키마), `skills/animate-ui/SKILL.md` + `references/{rules, tokens, feel, catalog, review, base-libraries, recipes/, interactions/(banner, count-badge, expanding-card, field-error, filter-grid, form-steps, list, reorder, skeleton, status-button, swipe-row)}`, `apps/v2/app/llms.txt`·`llms-full.txt`.
- 빈도 게이트(SKILL.md 99-104): "Constantly (press, tooltips, menus, tabs…) | Animate, quickly…; no hover scale", "Toggled from the keyboard all day (command palette…) | The shortest form". "On an open request, if no word fits, don't animate."
- 레벨 질문: 요청에 수준이 없으면 "**subtle**, **more** or **expressive**"를 한 번 묻고, 비대화형이면 subtle로 간다.
- SSR 규칙(SKILL.md 90행): "Content that enters on mount starts hidden in the server HTML; keep that for what is below the fold or decorative, never for the page's main text on first paint." Motion의 `useReducedMotion()`이나 렌더 중 matchMedia는 하이드레이션을 깨므로 쓰지 말라고 한다.
- `references/rules.md:65-67` "A4. Loops pause when nobody can see them": 무한 애니메이션과 캔버스는 화면 밖, 숨은 탭, 감소된 모션에서 멈춘다. 로딩 스피너는 예외로 느려지거나 opacity 펄스가 되고, 멈춘 프레임이 되지는 않는다.
- `references/review.md:5` `pnpm dlx @animate-ui/cli@latest audit`: 속성 비용(compositor/main-thread/paint/layout), `transition: all`, ease-in, 400ms 이상, hover scale, scale 0, `motion.h1` 첫 페인트 숨김, 무한 루프와 그 옆 `motion-reduce:` 유무, 감소된 모션 경로 없는 파일을 줄 단위로 보고한다. **Pottery Drift의 모션 규칙과 거의 같은 범위다.**
- 출처 고지: `skills/animate-ui/NOTICE.md`는 Emil Kowalski 스킬(MIT)에서 규칙을 가져왔다고 밝힌다.

### 5.5 라이선스
루트와 `packages/react/LICENSE.md`가 동일한 MIT + Commons Clause다: "so long as you do not sell or redistribute the components themselves in their original form—whether alone or in a bundle." npm 패키지를 의존성으로 쓰는 것은 "as part of an application"이라 허용된다 [inf]. **소스를 Pottery 레지스트리로 복사 배포하는 것은 불가**하다. 디렉터리 설명은 "A fully animated, open-source React component distribution"이라 오픈소스로 오인시킨다.

---

## 6. shadcn 본가 (`shadcn-ui/apps/v4/registry`)
- 모션 블록이나 컴포넌트는 사실상 없다. `motion/react`·`framer-motion`·`gsap` import가 0건이다. 애니메이션은 `tw-animate-css` 유틸리티(`animate-in`, `fade-in-0` 등)와 `animate-spin`·`animate-pulse` 정도다.
- 유일한 감소된 모션 흔적은 `bases/{base,radix,aria,ui-sdk}/ui/trace.tsx:63` `"cn-trace-title min-w-0 truncate motion-reduce:shimmer-none"`(AI 추적 UI의 쉬머).
- 대신 생태계 허브 역할을 한다. `directory.json`에 653개 레지스트리가 있고 `@magicui`, `@aceternity`, `@react-bits`, `@motion-primitives`, `@animate-ui`가 모두 등록돼 있다. `npx shadcn mcp`가 이 네임스페이스들을 에이전트에게 노출하는 공용 통로다(Magic UI, React Bits, Aceternity 문서가 모두 shadcn MCP를 안내).

---

## 7. 라이선스 정리 (재배포 관점)

| 소스 | 라이선스 | Pottery 레지스트리로 코드 재배포 | 비고 |
| --- | --- | --- | --- |
| Magic UI | MIT | 가능(고지 유지) | tweet-card는 서드파티 API |
| Motion-Primitives | MIT | 가능(고지 유지) | |
| React Bits | MIT + Commons Clause | **불가**("…in a bundle, or as a ported version") | 툴 출력물(Background Studio 등) 재배포도 금지 |
| Animate UI | MIT + Commons Clause | **불가** | npm 의존은 가능 [inf] |
| Aceternity | 독자 라이선스 | **불가**("regardless of modifications") | 일부 아이템은 API 토큰 필요 |
| Emil Kowalski 스킬 | MIT | 규칙과 문장 차용 가능 | animate-ui가 이미 이렇게 함 |
| GSAP(React Bits 18개가 의존) | GSAP Standard License(Webflow, 2025-04-30) | 의존성으로 쓰는 것은 별개 문제 | "Prohibited Uses: in tools that allow users to build visual animations without code"; "competes with Webflow's visual animation building capabilities" |
| Motion(`motion`) | MIT | — | Pottery 정책상 유일한 레시피 의존성 |

[inf] GSAP: Pottery 대시보드는 Theme 화면에서 모션 토큰을 편집하고 슬로모션 미리보기를 제공한다. GSAP 기반 레시피를 대시보드에서 시각적으로 조정하게 만들면 "visual animations without code" 조항에 걸릴 여지가 있다. 레시피는 Motion(MIT)과 CSS만 쓰고 GSAP는 금지하는 편이 안전하다.

결론: **Pottery는 MIT 두 곳(Magic UI, Motion-Primitives)에서만 코드를 출발점으로 삼을 수 있고, React Bits, Animate UI, Aceternity는 기법과 UX만 참고해 새로 써야 한다.** 차용한 아이템에는 `registry-item.json`의 메타 또는 파일 헤더에 원저작권 고지를 남긴다.

---

## 8. 에이전트의 사용과 오용 패턴

관찰(출처 있음)
1. **효과 쌓기**: Magic UI 레시피가 히어로에 배경 + 텍스트 등장 + 쉬머 버튼 3개를 권한다(`skills/magic-ui/references/recipes.md` Recipe 1). 제한 규칙은 "두 개 이하" 정도의 권고뿐이고 검사 수단이 없다.
2. **라이브러리 혼용**: Aceternity 블로그는 "Without a rule, Claude will add GSAP for one section"이라고 쓴다. React Bits는 한 카탈로그 안에서 motion, gsap, ogl, three를 섞는다.
3. **설치된 코드 재작성**: "Claude likes to tidy things"(Aceternity 블로그). shadcn CLI 재설치 시 덮어쓰기와 충돌한다.
4. **라이선스 오인**: React Bits llms.txt "free and open source", animate-ui 디렉터리 "open-source". 에이전트가 Commons Clause 코드를 다른 라이브러리로 옮기도록 유도될 수 있다 [inf].
5. **문서 규칙과 컴포넌트의 모순**: 문서는 "pause on hover/focus", "Respect useReducedMotion()", "use design tokens"를 요구하는데 해당 컴포넌트가 이를 지키지 않는다(§1.4, §3.4). 에이전트는 컴포넌트를 "as is"로 쓰라는 지시("Keep component APIs intact; prefer prop/className customization over rewriting internals", magic-ui SKILL.md)를 따르므로 결함이 그대로 제품에 들어간다.

[inf] 추가로 예상되는 오용
6. **앱 UI에 장식 모션**: 대시보드 KPI에 number-ticker, 테이블 행에 blur-fade, 설정 화면 배경에 particles를 넣는다. "랜딩용" 꼬리표가 컴포넌트 메타에 없어서 에이전트가 맥락을 구분하지 못한다. Magic UI llms.txt 헤더는 "landing page components"라고 쓰지만 아이템 메타에는 용도 필드가 없다.
7. **첫 화면 본문을 숨김 등장**: `initial="hidden"`인 blur-fade·text-generate로 h1을 감싸 LCP 지연, SSR 공백, 스크린샷 공백이 생긴다.
8. **루프 남발**: marquee, border-beam, shimmer, meteors, globe가 한 페이지에서 동시에 무한히 돈다(WCAG 2.2.2 위반 소지: 5초 넘는 자동 움직임은 정지 수단 필요).
9. **로케일 무시**: number-ticker의 en-US, text-scramble의 라틴 charset, 구분자 하드코딩, 고정 폭 word-rotate가 의사번역(+30~40% 길이)에서 잘린다.
10. **전역 부작용**: `window.onresize =`, `document.body.style.cursor = 'none'`.

---

## 9. Pottery에 주는 교훈

### 9.1 어떤 레시피 범주가 가치 있나 (근거 포함)
- **수요가 큰 범주**: 다섯 곳 모두 공통으로 가진 것은 텍스트 등장·분할, 숫자 카운터, 마키(로고 레일), 스크롤 등장, 스포트라이트·글로우 카드, 앰비언트 배경, 테두리 빔·쉬머, 커서/자석 효과다. Magic UI 스킬 휴리스틱과 Aceternity 상위 목록이 겹치는 것은 marquee, text 등장, 배경, CTA 강조다.
- **Pottery 정체성에 맞는 범주**: Pottery는 앱·B2B UI가 강점이다(기존 조사 노트 참조). 그러니 앱 UI에서도 정당한 "상태 변화 모션"(숫자 변화, 슬라이딩 하이라이트, 레이아웃 공유, 숫자 롤링)과 랜딩용 "몰입형"(스크롤 등장, 마키, 앰비언트 배경, 스포트라이트 카드)을 나눠 메타로 표시해야 한다. 앱 UI 쪽은 Motion-Primitives와 animate-ui 프리미티브가 증명한 수요(animated-background, sliding-number, morphing-dialog)이고, Pottery 정책상 이미 `motion-sheet`, `motion-reorder`가 예정된 자리다.
- **피할 범주**: WebGL 셰이더 배경 다수(React Bits 66/68), 전역 커서 대체, 3D·물리(Lanyard 1,463줄, `three`), 서드파티 데이터 카드(tweet-card). 이유는 셋이다. Pottery의 디바이스 매트릭스(360px, 저사양)와 검증 비용, "서드파티 없음" 원칙, 그리고 WebGL은 헤드리스 Chromium(SwiftShader)에서 렌더 결과가 불안정해 결정적 스크린샷이 어렵다는 점이다 [inf].

### 9.2 Pottery 레시피가 넘어야 할 품질 기준 (각 기준은 verify나 Drift로 검사 가능해야 함)
기준선은 animate-ui(감소된 모션 12/12, 세 조건 게이트, sr-only 최종값)다. 그보다 위로 가야 할 지점:

1. **감소된 모션 두 경로**: `prefers-reduced-motion`뿐 아니라 Pottery의 `data-motion="reduce"` 조상 속성도 따른다(pottery-motion M6). JS 레시피는 둘을 합친 `useReducedMotion` 훅 하나를 공유하고, `useSyncExternalStore` + 서버 스냅샷으로 구독한다(animate-ui 방식). 마운트 때 한 번만 읽는 React Bits 방식은 금지한다. 감소 시에는 이동·확대·루프를 없애고 최종 상태를 즉시 보이되, 페이드는 허용한다.
2. **최종 상태가 서버 HTML**: 첫 화면 본문을 `opacity:0`으로 서버 렌더하지 않는다. 등장 효과는 "하이드레이션 후 화면 밖에 있는 것만 숨겼다가 등장"으로 처리한다. JS가 없거나 헤드리스 전체 페이지 스크린샷에서도 콘텐츠가 보여야 한다. verify는 이를 "JS off / reduced / 스크롤 안 함" 스크린샷의 콘텐츠 존재로 확인한다.
3. **세 조건 정지**: 루프와 캔버스는 `inView && pageVisible && !reduce`일 때만 돈다. 5초 넘는 자동 움직임에는 일시정지 컨트롤이나 hover·**focus-within** 정지를 둔다(WCAG 2.2.2, pottery-motion M9).
4. **복제·분할의 접근성**: 마키 복제본은 `aria-hidden` + `inert`(포커스 중복 방지), 분할 텍스트는 원문 sr-only 하나 + 조각 aria-hidden(컨테이너 aria-label 겸용 금지), 숫자는 시각값 aria-hidden + sr-only 최종값(animate-ui counting-number 방식).
5. **정리 보장**: 모든 rAF·interval·observer·리스너는 `AbortController` 또는 cleanup으로 해제한다. 전역 할당(`window.onX =`, `document.body.style`)은 금지한다. `motion.create`를 렌더 안에서 호출하지 않는다. 언마운트 테스트(StrictMode 이중 마운트)로 확인한다.
6. **토큰만**: 색은 semantic 토큰(`light-dark()`가 이미 다크 처리)이고 `dark:` 분기는 금지한다(Drift `no-theme-overrides`). 시간·이징은 motion 토큰이고, 스프링은 토큰 이름으로 정의한다(animate-ui `spring.*`처럼 Pottery 토큰 파일에 추가). Drift는 이미 raw duration과 easing을 잡는다.
7. **로케일**: 숫자는 `@/lib/format`(Intl, 한국어 `만/억` 축약 옵션 포함)로 처리한다. 스크램블과 타이핑은 한글 음절 단위로 하고, 스크램블 charset은 원문 스크립트에서 고른다(한글이면 한글 음절). 회전 텍스트 폭은 가장 긴 문구로 측정한다(의사번역 +40%에서 잘리지 않게). RTL에서 마키 방향은 논리 방향을 따른다.
8. **서드파티 없음**: 폰트와 이미지 기본값은 로컬 또는 사용자 제공이다(React Bits의 Google Fonts, Unsplash 기본값을 반면교사로).
9. **의존성 하나**: `motion`만 쓴다(정책). GSAP, three, ogl, tsparticles는 금지한다. 순수 CSS로 되는 것(마키, 쉬머, 보더 빔, 그리드 패턴)은 의존성 없이 만든다.
10. **용도 메타**: `registry-item.json`의 `meta`에 `surface: "marketing" | "app"`, `loops: boolean`, `weight: "light" | "heavy"`를 둔다. 이를 스킬과 Drift가 읽는다(§9.3).

### 9.3 스킬에서 금지할 안티패턴 (pottery-motion 확장 또는 `pottery-immersive` 스킬 후보)
- **I1 한 뷰포트에 heavy 하나**: 뷰포트당 `weight: heavy`(배경, 캔버스, 무한 루프) 레시피는 최대 1개로 하고, 히어로에도 배경 + 텍스트 등장 + CTA 쉬머를 모두 쌓지 않는다(Magic UI Recipe 1의 반례). [inf] Drift 규칙 후보: 한 페이지 파일에서 `loops: true` 레시피 import가 2개 이상이면 warn.
- **I2 앱 UI에 marketing 레시피 금지**: `surface: "marketing"` 레시피를 대시보드, 폼, 테이블, 설정 화면에 쓰지 않는다. KPI 숫자는 `count-up`이 아니라 값 변경 시의 `number-roll`(app)만 허용하고 첫 렌더에는 애니메이션하지 않는다(pottery-motion "No motion on first render" 정책과 일치).
- **I3 첫 화면 본문 숨김 등장 금지**: h1, 리드 문단, 주 CTA를 등장 애니메이션으로 감싸지 않는다.
- **I4 설치 코드 재작성 대신 props**: 레시피 내부 수정 금지는 shadcn 관례와 같다. 단 Pottery는 품질을 보장하므로 "내부를 고치지 말라"는 근거가 실제로 성립한다.
- **I5 두 번째 애니메이션 라이브러리 금지**: GSAP, three, ogl, tsparticles 추가 금지(Aceternity 블로그의 관찰).
- **I6 외부 레지스트리 코드 이식 금지**: React Bits, Animate UI, Aceternity 소스를 Pottery 프로젝트 레지스트리나 공유 패키지로 옮기지 않는다(라이선스). 사용자가 해당 레지스트리에서 직접 설치하는 것은 그들의 선택이다.
- **I7 전역 부작용 금지**: 시스템 커서 숨김, 전역 핸들러 할당, 스크롤 하이재킹(휠 가로채기), body overflow 조작(오버레이 외)을 하지 않는다.
- **I8 의미 없는 루프 금지**: 로딩·진행과 연결되지 않은 무한 루프는 장식이다. 장식 루프는 I1 한도 안에서만, 일시정지 수단과 함께 쓴다.

### 9.4 레시피 후보 숏리스트 (8개)
의존성은 모두 `motion` 또는 없음, 감소된 모션 두 경로 + 세 조건 게이트 + 토큰 + 로케일 + verify 스토리(360/dark/ko/pseudo/reduce)를 갖춘다.

| # | 이름 | surface | 의존 | 한 줄 사양 |
| --- | --- | --- | --- | --- |
| 1 | `motion-reveal` | marketing | motion | 화면 밖 블록만 하이드레이션 후 숨겼다가 inView 1회 등장(opacity + `--motion-offset-enter`, 그룹 stagger 토큰). 서버 HTML과 reduce 상태는 최종 상태이고 첫 뷰포트 요소에는 적용하지 않는다. |
| 2 | `motion-split-text` | marketing | motion | 단어 또는 한글 음절 단위 등장. 원문 sr-only 하나 + 조각 aria-hidden, `Intl.Segmenter`로 분할(조합 문자·이모지 안전). reduce면 통째로 페이드, 의사번역 길이에서도 줄바꿈이 유지된다. |
| 3 | `number-roll` | app + marketing | motion | 값이 **바뀔 때만** 자릿수 롤링(첫 렌더는 정지). `@/lib/format`(Intl, ko `만/억` 옵션) 사용, 시각값 aria-hidden + sr-only 최종값, `tabular-nums`, reduce면 즉시 점프. |
| 4 | `marquee` | marketing | 없음(CSS) | CSS keyframes + 토큰 속도. 복제본 `aria-hidden` + `inert`, hover·focus-within·화면 밖·숨은 탭에서 `animation-play-state: paused`, 일시정지 버튼 슬롯, reduce면 정적 가로 스크롤 목록, 논리 방향(RTL) 대응. |
| 5 | `spotlight-card` | marketing (app 카드 hover 제한 허용) | 없음(CSS 변수 + pointer 이벤트) | 포인터를 따르는 radial 하이라이트와 테두리 글로우. `(hover: hover) and (pointer: fine)`에서만 동작하고 터치(360px)에서는 정적이다. 색은 semantic 토큰, 리스너는 AbortController로 정리, 장식 레이어는 aria-hidden. |
| 6 | `ambient-backdrop` | marketing | 없음(CSS/SVG), 선택적 canvas | 그리드·도트·그라디언트·노이즈 계열 배경 한 종(heavy 1개 규칙 대상). 기본은 정적 SVG/CSS이고 선택적 느린 드리프트는 세 조건 게이트를 따른다. 대비 보장을 위해 콘텐츠 영역 마스크를 내장하고 aria-hidden + pointer-events-none. WebGL 없음. |
| 7 | `motion-highlight` | app | motion | 탭, 세그먼트, 메뉴, 리스트에서 선택·호버 배경이 `layoutId`로 미끄러지는 공유 하이라이트(Motion-Primitives animated-background와 animate-ui highlight 계열 수요). Base UI 탭/툴바와 조합하고, 키보드 이동도 같은 모션, 빈도 높은 곳은 `duration-instant`, reduce면 즉시 이동. |
| 8 | `scroll-progress` | marketing·문서 | 없음(CSS scroll-driven) 또는 motion | 읽기 진행 바. CSS `animation-timeline: scroll()` 우선이고 미지원 시 Motion `useScroll` 폴백. `role="progressbar"` 대신 장식 aria-hidden(본문 위치는 스크린리더가 이미 안다), 토큰 색, reduce에서도 진행 정보는 유지(이동이 아니라 상태이므로). |

보류 후보: `confetti`(성공 순간 한 번, `canvas-confetti`는 의존성이 생겨 CSS/Motion 재구현 필요), `text-rotate`(마케팅 헤드라인 단어 교체. 2번과 겹쳐서 2번의 옵션으로), `magnetic`(포인터 전용 장식이라 가치가 낮음), `motion-sheet`·`motion-reorder`(이미 Pottery 모션 정책에 예정된 앱 레시피라 이 숏리스트와 별도 트랙).

### 9.5 검증과 배포 측면 메모
- 각 레시피 스토리는 `motion:reduce`와 기본 상태 스크린샷이 **같은 콘텐츠를 보여야** 한다(차이는 위치와 스타일뿐). verify 판정 규칙 후보: reduce 스크린샷에서 텍스트 노드 가시성 = 기본 최종 프레임의 가시성.
- 결정적 스크린샷을 위해 루프 레시피는 `data-motion="reduce"` 또는 verify 플래그에서 t=0 정지 프레임을 렌더한다.
- 에이전트 자료: Pottery는 이미 스킬과 `pottery info`가 있으니 Magic UI식 별도 MCP는 불필요하다 [inf]. llms.txt 대신 레시피 메타(`surface`, `weight`, `loops`)를 `pottery find`와 스킬이 읽게 하는 편이 Pottery 방식에 맞는다. animate-ui `audit`의 검사 항목(속성 비용, 루프 옆 reduce 경로, `motion.h1` 첫 페인트 숨김)은 Drift 모션 규칙 확장 목록으로 쓸 만하다.
