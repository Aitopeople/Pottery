# 셰이더 라이브러리 코드 조사: Pottery `ambient-canvas` 레시피의 기반 (조사일 2026-12-10)

읽은 소스(모두 shallow clone, 빌드·스크립트는 실행하지 않음). 경로는 아래 루트 기준이다.

| 약칭 | 저장소 | 커밋 | 로컬 루트 |
|---|---|---|---|
| **SFX** | github.com/shader-effects-inc/shaders (npm `shaders` 5.0.1) | `2ec1d92` (2026-12-04) | `scratchpad/shaders-src` |
| **Paper** | github.com/paper-design/shaders (npm `@paper-design/shaders(-react)` 0.0.84) | `0b37965` (2026-12-02) | `scratchpad/paper-src` |
| **SG** | github.com/ruucm/shadergradient (`@shadergradient/react` 2.4.24) | `68bdd74` (2026-09-23) | `scratchpad/shadergradient-src` |
| **OGL** | github.com/oframe/ogl (1.0.11) | `385ce65` (2025-04-13) | `scratchpad/ogl-src` |

`scratchpad` = `C:/Users/user/AppData/Local/Temp/claude/s/911083696533/scratchpad`. Pottery 쪽 근거는 저장소 경로(`packages/...`)로 적었다. Playwright 사실은 Pottery에 설치된 `playwright-core@1.65.2`(Chromium 159.0.8154.6)에서 확인했다. 코드에서 직접 확인하지 못한 판단은 **[inf]**로 표시했다.

---

## 0. Takeaway

- **Paper Shaders가 Pottery의 기본 엔진에 맞다.** WebGL2, 의존성 0, Apache-2.0, 텔레메트리·네트워크 호출 없음, `speed=0` + `frame=N`이면 rAF 루프 없이 결정적 정지 프레임이 나온다. 셰이더 하나가 소스 기준 gzip 2~8KB다. Pottery가 쓰는 Playwright는 기본 스위치에 `--enable-unsafe-swiftshader`를 넣으므로 headless Chromium에서 WebGL2가 돈다.
- **SFX(`shaders`)는 표현력이 훨씬 크지만 기본 엔진으로는 맞지 않는다.** TypeGPU 위에 선 WebGPU 전용 엔진이라 WebGPU가 없으면 캔버스가 투명하게 남는다. TypeGPU의 런타임 코드 생성기가 함께 실려서 컴포넌트 하나만 써도 React 제외 약 350KB(gzip)다(§7). 헤드리스 검증은 새 헤드리스 모드에서 된다(§7, 아래 실측 정정). 외부 사용자 도메인에서는 5% 샘플링 텔레메트리가 기본으로 켜져 있다. `Text`/`Ascii`는 Google Fonts를, `ImageTexture`/`VideoTexture` 기본값은 shaders.com 샘플을 불러온다. reduced motion 처리가 없고, React `<Shader>`는 고정 프레임 API를 노출하지 않는다. 다만 `shaders/core`의 `createRendererFromJSON`은 frame-lock 결정적 렌더와 `setOnUnavailable`을 제공하고 텔레메트리 경로를 타지 않는다. 그래서 나중에 별도 opt-in 어댑터로 붙일 수는 있다.
- **래퍼가 반드시 더할 것**(두 엔진 공통): 포스터(SSR·무GPU·reduced motion용), 일시정지 컨트롤(WCAG 2.2.2), reduced motion이면 정지 프레임, DPR·픽셀 상한, lazy mount, `onUnavailable`, 장식용 기본값 `aria-hidden`, 토큰 색 해석(Paper는 hex/rgb/hsl만 받음), 테스트용 still 모드와 `data-state`.
- **검증:** 셰이더 결정성은 `page.clock`보다 래퍼의 still 모드(`frame` 고정)로 얻는 편이 낫다. Pottery `SETTLE`은 rAF와 `performance.now()`에 기대므로, 가짜 시계를 멈추면 멈춰 버린다. 무GPU 축은 `context.addInitScript`로 `getContext('webgl2'|'webgpu')`를 null로 만들고 `navigator.gpu`를 지워서 만든다.

---

## 1. SFX — `shaders` (shader-effects-inc)

### 1.1 `<Shader>` 공개 API (React)
`packages/react/src/engine/Shader.tsx`

```ts
interface ShaderProps {
  children?: React.ReactNode;
  disableTelemetry?: boolean;          // 기본 false
  colorSpace?: 'p3-linear' | 'srgb';   // 기본 'p3-linear'
  toneMapping?: 'linear'|'reinhard'|'cineon'|'aces'|'agx'|'neutral'|'hable'|'unreal';
  isPreview?: boolean;
  onReady?: () => void;
  onUnavailable?: (reason: GpuFailureReason) => void;
  style?: React.CSSProperties; className?: string;
  [key: string]: any;                  // 나머지는 컨테이너 <div>로 spread → aria-* 전달 가능
}
```
- DOM: `<div class="shader ...">` 안에 `<canvas data-renderer="shaders" style="width:100%;height:100%;display:block">`와 children. children은 레이어 컴포넌트이고 DOM을 그리지 않는다(HTMLInCanvas는 예외).
- `onUnavailable` 문서: "the canvas will stay transparent for good. Fires at most once, and nothing is written to the console". 폴백 UI는 호출자가 그린다.
- 수명주기: 마운트 시 컨테이너 크기가 0이 아니면 바로 초기화한다. `IntersectionObserver({threshold:0})`로 보이면 `startAnimation()`, 안 보이면 `stopAnimation()`을 부른다. 렌더러 내부에도 화면 밖 1FPS 스로틀이 있다(`core/src/gpu/frame.ts:163` "Off-screen render interval (1 FPS)"). SKILL.md도 "Offscreen canvases drop to about 1fps on their own"이라고 쓴다.
- `colorSpace`나 `toneMapping`이 바뀌면 렌더러를 정리하고 다시 초기화한다.
- **ref가 없다.** 렌더러는 `rendererRef` 내부에 숨어 있어 pause/frame API를 호출자가 잡을 수 없다(`forwardRef`/`useImperativeHandle` 없음).
- `prefers-reduced-motion`: 저장소 전체 grep 결과 0건. **처리가 없다.**
- DPR: `core/src/utilities/device.ts` `maxPixelRatioForDevice()`가 데스크톱은 2, `(pointer: coarse)`이고 긴 변 1366px 이하인 뷰포트는 1.5로 자른다. `isMobileGpuViewport()`가 참이면 일부 셰이더가 **가벼운 변형을 컴파일**한다(같은 파일 주석 "shaders read it once to compile a lighter variant for mobile"). → Pottery의 `viewport:360 input:touch` 조건에서는 다른 그림이 나올 수 있다 [inf: Playwright `hasTouch`가 `pointer: coarse`를 맞추는지는 확인 필요].

### 1.2 레이어 컴포넌트
`packages/react/src/engine/component.template.tsx`(빌드 때 컴포넌트마다 생성), 카탈로그는 `skills/shaders/SKILL.md`의 `catalog:start` 블록.
- 공통 props(`BaseShaderProps`): `blendMode, opacity, visible, id, maskSource, maskType, renderOrder, transform, boundingBox, flow, absolute, ref, children`.
- 컴포넌트별 props는 `Partial<ComponentProps>`다. 숫자나 `{x,y}` 자리에 **prop driver** 객체를 넣을 수 있다: `{type:'auto-animate'|'mouse'|'mouse-position'|'map', ...}`(`isPropDriver`).
- 201개 컴포넌트, 10개 카테고리(Textures 55, Shapes 16, Shape Effects 24, Blurs 9, Distortions 22, Adjustments 14, Stylize 31, Interactive 16, Transitions 13, Utilities 1). 앰비언트 후보: `MeshGradient, FlowingGradient, Aurora, Plasma, Swirl, SimplexNoise, PerlinNoise, StudioBackground, Godrays, Satin, Strands, DotGrid, FilmGrain(효과)`.
- 레이어 순서: "first child at the bottom, last on top". 효과는 앞에서 그린 것에 적용된다("Effects apply to what's drawn before them").
- 바닐라: `packages/js/src/createShader.ts` → `ShaderInstance { getFailureReason, update, resize, pause, resume, destroy }`(`packages/js/src/types.ts`). 옵션은 `disableTelemetry, observeElement, onError(reason), gpu(공유 device)` 등. 실패 사유: `'unsupported'|'no-adapter'|'no-device'|'init-failed'|'device-lost'|'out-of-memory'|'gpu-error'|'render-failed'|'limit-exceeded'|'unrecoverable'|'rebuild_failed'`.

### 1.3 컴포넌트 정의: `defineShader`, props 스키마, ui 메타데이터
예: `packages/core/src/shaders/MeshGradient/index.ts`(폴더마다 `index.ts` + `cover.jpg`)
```ts
export const componentDefinition = defineShader<ComponentProps>({
  name: "MeshGradient", role: 'generator', category: "Textures",
  description: "Flowing mesh gradient of soft drifting color swaths ...",
  boundingBoxDeclaration: { aspectRatio: null, supportsResizeFit: true },
  animatedTime: { speed: 'speed' },          // 렌더러가 노드별 _animTime 누적
  extraFields: { meshAnchors: { schema: schema.arrayOf(schema.vec4f, 4), initial: [...] } },
  props: {
    colorA: { default: '#1a0533', transform: transformColor, description: '...',
              ui: { type: 'color', label: 'Color A', group: 'Colors' } },
    colorSpace: { default: 'oklab', transform: transformColorSpace, compileTime: true,
                  ui: { type: 'select', options: colorSpaceOptions, ... } },
    variation: { default: 0.35, recompile: crosses(0),
                 ui: { type: ['range','map'], min: 0, max: 1, step: 0.01, ... } },
    speed: { default: 1, ui: { type: 'range', min: 0, max: 10, step: 0.1, group: 'Animation' } },
    seed:  { default: 0, ... },
  },
  // paint/fragment: std 프리미티브 조합 또는 wgsl`...`
})
```
- `PropUIType`(`core/src/gpu/contract.ts:688`): `'text'|'number'|'range'|'color'|'checkbox'|'select'|'origin'|'position'|'image-upload'|'video-upload'|'map'|'shape'|'shape3d'|'gradient-stops'|'font-family'|'font-weight'|'layer'|'list'`. `type: ['range','map']`는 "prop driver로 매핑 가능"을 뜻한다.
- `compileTime: true`나 `recompile: crosses(x)`인 prop은 바꾸면 재컴파일된다. SKILL은 "Animate runtime props"라고 권한다.
- 사용자 정의: `defineShader({name, props, paint: wgsl\`...\`})` + `<CustomShader src={Halo} />`(README "Build your own component"). 문서: `packages/core/docs/std/*.md`(define, paint, noise, motion …).
- `animatedTime` 시맨틱(`core/src/gpu/porters.ts:215`): "advances it every frame by `deltaTime * <speedProp>.value` (speed=0 pauses, no rewind)".
- 흥미로운 점: SFX `MeshGradient` 주석에 "(paper-shaders' 3.0)"이 있다. 스월 상수를 Paper에서 가져왔다는 뜻이다.

### 1.4 프리셋 직렬화
- 형식(`core/src/presetRenderer.ts`): `PresetConfig { components: ComponentConfig[]; structureVersion?: number }`, `ComponentConfig { type: string; id?: string; props?: Record<string, any>; children?: ComponentConfig[] }`. 레이어 트리를 그대로 JSON으로 옮긴 꼴이다.
- 코드 생성: `packages/js/src/utils/generatePresetCode.ts:3447` `generatePresetCode(preset, colorSpace?, toneMapping?, options)`가 프레임워크 코드를 만든다(`shaders/react/codegen` 등). 앱이나 CLI가 설치한 컴포넌트 파일은 `shaders.lock.json`(sha256 해시, `LockSource kind:'preset'|'preview'`)과 `shaders.config.ts`(`framework, project, outDir, publicDir`)로 추적한다(`packages/shaders/src/cli/lockFile.ts`, `src/config.ts`). 애니메이션은 옆 파일 `<Component>.animations.ts`에 둔다.
- Pro 미리보기: `packages/react/src/engine/Preview.tsx`가 `https://shaders.com/api/preview/{shader|preset}/...`에서 난독화된 정의를 fetch해 워터마크를 붙여 렌더한다. `isPreview=true`면 텔레메트리 샘플링 없이 항상 수집한다(1.6 참고). **Pottery는 쓰지 않는다.**

### 1.5 에이전트 표면: SKILL.md, components.md, llms.txt, MCP
- **`skills/shaders/SKILL.md`**(173줄). 섹션: Designing with the Shaders MCP / Setting up / Composing an effect(규칙) / Dynamic props / Framework idioms / Recipes(4개) / Picking components(자동 생성 카탈로그) / Writing a component / Keeping effects fast / Don't. 에이전트 규칙 발췌:
  - "Size the canvas with CSS on `<Shader>` … Never style the inner `<canvas>`."
  - "Props are real; change the values, keep the structure."(레시피 머리말)
  - "Don't invent prop names. Check `components.md`, then the component's docs page."
  - "Don't install `three`, `@react-three/fiber`, `ogl` or write raw WebGL for an effect a component covers."
  - "Hide layers with `visible={false}`, not `opacity={0}`."
  - "Writing code, you can't see what you render, so keep compositions simple and ask the user to check the result."
  - MCP 우선: "If the Shaders MCP is connected (its tools start with `editor-`), design shaders there, not in code."
- **`skills/shaders/components.md`**(238줄): `packages/shaders/scripts/generateSkillDocs.ts`가 레지스트리에서 생성한다("Do not edit"). 컴포넌트당 한 줄 설명이고 효과에는 "Needs input"을 표시한다. 정확한 props는 `https://shaders.com/docs/components/<Name>`을 `Accept: text/markdown`으로 받으라고 안내한다. **런타임 웹 의존이다.**
- **llms.txt**: 두 종류다. (a) 웹의 `shaders.com/llms.txt`, `llms-full.txt`(전체 컴포넌트 레퍼런스). (b) 패키지 안의 `shaders/llms.txt` export. 이것은 `packages/core/scripts/docsManifest.ts` `renderLlmsText()`가 만든 **std 어휘**(커스텀 셰이더 작성용) 문서다("# Shaders std vocabulary (engine x)"). `packages/shaders/scripts/build.ts:468`은 "Published so agents and tools can read the vocabulary of the exact version they installed."라고 적는다.
- **MCP**: `packages/shaders/src/cli/installMcp.ts`. 원격 HTTP 서버 `MCP_URL = 'https://shaders.com/mcp'`, 서버 이름 `shaders`, `add-mcp`로 에이전트 설정에 upsert한다. 처음 연결할 때 Shaders 계정 로그인이 필요하고, 데스크톱 앱이 켜져 있어야 한다(README "Keep the app open"). 서버 코드는 이 저장소에 없다. 도구 접두사 `editor-`, 가이드 `editor-guide`, `install-guide`(SKILL.md). 무료 계정은 에이전트 편집 주 200회(README).

### 1.6 텔레메트리와 런타임 URL — 끄는 법
- 텔레메트리(`core/src/telemetry/*`):
  - 엔드포인트 `'https://shaders.com/api/telemetry'`, `samplingRate: 0.05`, 5초 수집(`config.ts`).
  - 시작 조건: `isExternalUser()` = 호스트명에 `shaders.com`이 없고 `localhost`·`127.0.0.1`이 아님(`telemetry/index.ts`) → `shouldCollectTelemetry()`: `disableTelemetry` prop, `navigator.doNotTrack === '1'`이면 끄고, `isPreview`면 항상 수집, 그 밖에는 `Math.random() < 0.05`.
  - 페이로드: 성능(fps, frameTime, jank), 렌더러 타입, 컴포넌트 이름 목록, `environment { domain: window.location.hostname, browserFamily, deviceType }`(`environmentCollector.ts`).
  - 시작 위치: React/Solid `Shader.tsx`, `packages/js/src/createShader.ts:361`. **`createRendererFromJSON`(core)은 텔레메트리를 시작하지 않는다**(grep으로 확인).
  - 끄는 법: `<Shader disableTelemetry>` / `createShader(..., {disableTelemetry:true})`. 주석상 마운트 때 한 번만 평가한다("disableTelemetry is intentionally evaluated only on mount"). **Pottery 래퍼는 이 값을 하드코딩해 사용자가 켤 수 없게 해야 한다.**
- 런타임 원격 URL:
  - `utilities/fonts.ts` `loadGoogleFont()`: `fonts.googleapis.com/css2?...`에 `<link>`를 주입한다. `Text`(`shaders/Text/index.ts:180`), std `inputs/text.ts`, `gpu/kit/overlayParts.ts`에서 부른다. `Ascii`(`shaders/Ascii/index.ts:38`)는 모노 폰트를 직접 주입한다. **끄는 옵션이 없다** → Pottery 허용 목록에서 `Text`, `Ascii`와 텍스트 오버레이 컴포넌트를 빼야 한다.
  - `ImageTexture.url` 기본값 `"https://shaders.com/sample.jpg"`, `VideoTexture` 기본값 `"https://shaders.com/sample.mp4"`. → url을 넘기지 않으면 shaders.com에 요청한다. 미디어 레이어를 허용 목록에서 빼거나 url을 필수로 만든다.
  - `fetch(url, {mode:'cors'})`: SVG/메시/SDF shape(`gpu/kit/sdf.ts`, `meshField.ts`, `svgSdfGenerate.ts`, `utilities/sdfBounds.ts`). 사용자가 준 URL만 읽는다.
  - `Preview`/`createPreview`: shaders.com API, 사용 금지.

### 1.7 라이선스: 코어 vs Pro
- 저장소와 npm `shaders`는 MIT다(`LICENSE`, "Copyright (c) 2026 Shader Effects Inc."). README: "The engine, every component and the framework bindings … are MIT licensed".
- 데스크톱 앱, Pro 라이브러리(1,000+ 셰이더), 플랫폼 기능은 별도 약관(`shaders.com/license`)이다. Pro 셰이더는 CLI `install`/`search`나 `<Preview>`(워터마크)로 들어온다. → Pottery 레지스트리는 **MIT 코어 컴포넌트만** 참조하고 Pro 프리셋 ID나 `<Preview>`는 쓰지 않는다.
- 의존성: `typegpu 0.12.11`, `colorjs.io ^0.7.1`(`packages/core/package.json`). 번들 크기는 빌드하지 않아 재지 않았다. 엔진 소스(`core/src/{gpu,std,utilities}`)만 약 4.1MB TS이고 컴포넌트당 별도 entry(`./core/MeshGradient` 등 export 258개)다 → 최소 수백 KB 규모로 본다 [inf].

### 1.8 고정 프레임/시간을 렌더할 수 있나?
- **React `<Shader>`/`createShader`에는 공개 API가 없다.** `pause()`(마지막 프레임 유지)와 레이어별 `speed`만 있다. 처음부터 `speed={0}`이면 `_animTime`이 0에 머문다 [inf: 모든 레이어가 `animatedTime`을 쓰지는 않는다. `auto-animate` driver, 시뮬레이션, 파티클은 전역 시계나 상태를 따로 쓴다].
- **코어에는 있다.** `shaders/core`의 `createRendererFromJSON(preset, options)` → `{ initialize(canvas), renderFrame({deltaSeconds?, waitForGpu?}), updatePreset, getGPUContext, dispose, setOnUnavailable, getFailureReason }`(`core/src/presetRenderer.ts`).
  - 문서: "Does NOT start animation loop - partner controls rendering".
  - `renderFrame({deltaSeconds})`가 frame-lock을 건다: "the clocks restart at 0 … a frame becomes a pure function of the deltas rendered before it, so the same frame rendered in two tabs is pixel-identical". `{deltaSeconds: 0}` = "repaint without advancing time".
  - 주의: "Simulation components (CursorRipples, DataMosh, Voxels …) depend on the step sequence … Step those at the output frame rate."
  - 렌더러 내부 API: `setFrameLocked`, `renderSyntheticFrame(delta)`, `setTimeOrigin`, `setFrameRateCap(fps)`(최소 10), `setResolutionScale(0.05–1)`, `profileGpu({frames})`(timestamp-query 필요), `getPerformanceStats()`(`core/src/gpu/index.ts:3961~4110`).
  - GPU 펜스 비용: Chromium 약 1ms, Firefox 152 약 104ms(주석).

### 1.9 Pottery 래퍼가 SFX에 더해야 할 것
1. 엔진 진입은 `createRendererFromJSON`으로 한다(텔레메트리 경로가 없고 frame-lock을 지원). 래퍼가 rAF를 소유하고 `renderFrame({deltaSeconds: dt*speed})`를 부른다 → pause, still, 결정성을 모두 래퍼가 통제한다. 대안으로 `<Shader disableTelemetry>`를 쓰면 still/frame 통제를 잃는다.
2. 마운트 전에 `getWebGPUSupport()`로 확인한다(`core/src/gpu/support.ts:215`, adapter 요청까지 함) → 실패하면 포스터를 그리고 `onUnavailable`을 부른다.
3. 포스터, reduced motion(still = `deltaSeconds:0`만 렌더), 일시정지 버튼, DPR 상한(`setResolutionScale`), lazy mount, `aria-hidden`.
4. 허용 목록: generator 계열과 MIT 코어만. 금지: `Text`, `Ascii`, `ImageTexture`/`VideoTexture`(로컬 url 강제가 아니면), `WebcamTexture`, `HTMLInCanvas`, 시뮬레이션·Interactive 계열(결정성 깨짐).
5. 실제 GPU 비용 프로파일은 `profileGpu`로 할 수 있지만 SwiftShader에서는 의미가 없다 [inf].

---

## 2. Paper Shaders

### 2.1 정확한 API
- 패키지: `@paper-design/shaders`(바닐라: `ShaderMount` 클래스 + 셰이더별 `xxxFragmentShader` 문자열, 의존성 `{}`)와 `@paper-design/shaders-react`(peer `react ^18||^19`). 둘 다 0.0.84이고 README는 "Please pin your dependency – we will ship breaking changes under 0.0.x versioning"이라고 쓴다.
- React 공통 props(`packages/shaders-react/src/shader-mount.tsx`):
  ```ts
  interface ShaderComponentProps extends Omit<React.ComponentProps<'div'>, 'color'|'ref'> {
    ref?: React.Ref<PaperShaderElement>;
    minPixelRatio?: number;          // 기본 2
    maxPixelCount?: number;          // 기본 1920*1080*4 = 8,294,400
    webGlContextAttributes?: WebGLContextAttributes;  // 마운트 때만 읽음(ref 저장)
    width?: string|number; height?: string|number;
  }
  // ShaderMotionParams: speed?: number; frame?: number
  ```
  셰이더별 props는 `XxxParams` + 공통 sizing `ShaderSizingParams { fit?: 'none'|'contain'|'cover'; scale; rotation; originX; originY; offsetX; offsetY; worldWidth; worldHeight }`(`packages/shaders/src/shader-sizing.ts`)다. 예: `MeshGradient`는 `colors: string[]`(최대 10, `meshGradientMeta.maxColorCount`), `distortion, swirl, grainMixer, grainOverlay, speed, frame`.
- `div` props가 전부 spread되므로 `aria-hidden`, `role`, `className`, `children`이 컨테이너 `div`에 간다. 캔버스는 `div` 첫 자식으로 prepend되고, 주입 CSS가 `z-index:-1; position:absolute; inset:0`, 부모는 `isolation:isolate; position:relative`(`@layer paper-shaders`, `:where([data-paper-shader])`)다 → 콘텐츠를 children으로 위에 올릴 수 있다. `border-radius: inherit`도 준다.
- `frame`/`speed` 시맨틱(`docs/src/shader-defs/common-param-def.ts`): "speed=0 stops the animation loop", "When speed=0 frame fully defines the state of static shader". `frame`은 밀리초다(`u_time = currentFrame * 0.001`).
- 프리셋 export: `meshGradientPresets` 등 `ShaderPreset<T> = { name; params: Required<T> }`. 이미지 셰이더는 `ImageShaderPreset`이고 image를 뺀다.
- 색: `getShaderColorFromString`(`packages/shaders/src/get-shader-color-from-string.ts`)은 `#hex`, `rgb()`, `hsl()`, 숫자 배열만 받는다. 그 밖은 `console.error('Unsupported color format')` 후 fallback이다. **`oklch()`와 `var(--token)`은 받지 않는다** → 래퍼가 토큰을 sRGB로 바꿔야 한다(예: 1×1 2D canvas `fillStyle=getComputedStyle(...)` → `getImageData`) [inf: 구현 제안].

### 2.2 마운트 내부(`packages/shaders/src/shader-mount.ts`, 814줄)
- `canvas.getContext('webgl2', {antialias:false, depth:false, stencil:false, ...attrs})`. 실패하면 `throw new Error('Paper Shaders: WebGL is not supported in this browser')`. **WebGL1 폴백은 없다**(CHANGELOG "Switched from `WebGLRenderingContext` to `WebGL2RenderingContext`").
- 프로그램: 풀스크린 삼각형 2개, 고정 vertex shader(`vertex-shader.ts`)가 sizing uniform으로 `v_objectUV`/`v_patternUV`를 만든다. `MEDIUM_FLOAT` precision이 23비트 미만이면 `mediump`를 `highp`로 치환한다("Shaders fail on 10 bit").
- uniform: 고정 `u_time`, `u_pixelRatio`, `u_resolution`. 제공 uniform은 타입별로 `uniform1f/2fv/3fv/4fv/Matrix3fv/Matrix4fv/1i(boolean)`, `HTMLImageElement`는 텍스처 + `<name>AspectRatio`, 값 캐시로 변경분만 쓴다. 노이즈 텍스처는 **인라인 data URI PNG**(`get-shader-noise-texture.ts`, 약 23KB)다 → 네트워크가 없다.
- 크기: `ResizeObserver`(`devicePixelContentBoxSize` 우선) → 목표 = 실제 디바이스 픽셀 × `max(1, minPixelRatio/dpr)` × pinch zoom, 그다음 `maxPixelCount`로 클램프한다. Safari는 줌을 추정한다(`bestGuessBrowserZoom`). `visualViewport` resize에서 observer를 다시 붙인다. 리사이즈하면 즉시 `render(performance.now())`.
- 루프: `speed !== 0`일 때만 rAF를 돌리고 `currentFrame += dt * currentSpeed`. **일시정지:** `currentSpeed = (document.hidden || !isInViewport) ? 0 : speed`. `IntersectionObserver`(기본 threshold) + `visibilitychange`를 쓰고, 속도가 0이 되면 `cancelAnimationFrame`(지속 비용 0).
- 공개 메서드: `setFrame(ms)`(루프가 없으면 즉시 동기 렌더), `setSpeed`, `setUniforms`, `setMaxPixelCount`, `setMinPixelRatio`, `getCurrentFrame`, `dispose`(텍스처·프로그램 삭제, `WEBGL_lose_context.loseContext()`, observer 해제, 캔버스 제거). 인스턴스는 `div.paperShaderMount`로 노출된다(`isPaperShaderElement`).
- `preserveDrawingBuffer`는 기본 false다. `webGlContextAttributes`로 켤 수 있다.

### 2.3 셰이더와 프리셋 목록(30개, `packages/shaders-react/src/shaders/*.tsx`)
| 셰이더 | 프리셋 | 기본 speed |
|---|---|---|
| mesh-gradient | Default, Ink, Purple, Beach | 1 / 0.6 / 0.1 / 1 |
| grain-gradient | Default, Wave, Dots, Truchet, Ripple, Blob | 1 |
| static-mesh-gradient | Default, Sea, 1960s, Sunset | 0(정적) |
| static-radial-gradient | Default, Cross Section, Radial, Lo-Fi | 0 |
| warp | Default, Cauldron Pot, Live Ink, Kelp, Nectar, Passion | 1~20 |
| swirl | Default, Opening, 007, Candy | 0.32~1 |
| neuro-noise | Default, Sensation, Bloodstream, Ghost | 1 |
| god-rays | Default, Warp, Linear, Ether | 0.5~2 |
| simplex-noise | Default, Bubblegum, Spots, First contact | 0.5~2 |
| perlin-noise | Default, Nintendo Water, Moss, Worms | 0~0.5 |
| smoke-ring | Default, Solar, Line, Cloud | 0.5~4 |
| metaballs | Default, Ink Drops, Background, Solar | 0.5~2 |
| voronoi | Default, Cells, Bubbles, Lights | 0.5 |
| spiral | Default, Droplet, Jungle, Swirl | 0.75~1 |
| waves | Default, Groovy, Tangled up, Ride the wave | (없음=정적) |
| dot-grid | Default, Triangles, Tree line, Wallpaper | (없음=정적) |
| dot-orbit | Default, Shine, Bubbles, Hallucinatory | 0.1~5 |
| color-panels | Default, Glass, Gradient, Opening | 0.5~2 |
| pulsing-border | Default, Circle, Northern lights, Solid line | 0.18~1 |
| dithering | Default, Sine Wave, Bugs, Ripple, Swirl, Warp | 1 |
| paper-texture | Default, Creased, Spread, Flat | 0 (이미지) |
| fluted-glass, water, image-dithering, halftone-dots, halftone-cmyk, lens-distortion, heatmap, liquid-metal, gem-smoke | 각 2~4개 | 이미지 입력 필터 |

이미지를 받는 셰이더 10개: fluted-glass, gem-smoke, halftone-cmyk, halftone-dots, heatmap, image-dithering, lens-distortion, liquid-metal, paper-texture, water. React에서 문자열 uniform은 URL로 보고 `new Image()`로 로드하고, 외부 오리진이면 `crossOrigin='anonymous'`. `gem-smoke`/`liquid-metal`은 blob URL에 `fetch`를 쓴다.

### 2.4 shadcn `registry.json`(`docs/registry.json`)
- `$schema: https://ui.shadcn.com/schema/registry.json`, `name: "Paper Shaders"`, items 30개. 모두 `type: "registry:component"`, `dependencies: ["@paper-design/shaders-react"]`, 파일 하나 `registry/<name>-example.tsx`.
- 예제는 얇다: `export function MeshGradientExample(props) { return <MeshGradient style={{ position: 'fixed', width: '100%', height: '100%' }} {...props} /> }`. 일부만 `'use client'`(예: heatmap)다. 빌드는 `docs/package.json` `"build": "bun llms && next build && shadcn build"`.
- llms: `docs/src/generate-llms-txt.ts`가 `shader-defs/*-def.ts`(파라미터 이름, 타입, min/max/step, `recommendedRange`, enum options, `isColor`)로 `llms-full.txt`를 만든다. 에이전트용 skill/MCP는 없다.
- 시사점 [inf]: 이 레지스트리는 "fixed 풀스크린 예제"일 뿐 포스터, reduced motion, 일시정지, 폴백이 없다. Pottery는 이 아이템을 재사용하지 말고 자체 `ambient-canvas` 아이템이 `@paper-design/shaders-react`를 dependency로 갖게 한다.

### 2.5 번들 크기(셰이더별)
빌드는 하지 않았다. `build.js`는 esbuild, **파일별 ESM**(`minify:false`, `treeShaking:true`), `sideEffects:false`라 소비자 번들러가 쓰지 않는 셰이더를 버린다. 소스 gzip 근사(주석 포함, GLSL 템플릿 문자열은 minify 대상이 아님):
- 공통: `shader-mount.ts` 9.7KB, `vertex-shader.ts` 1.3KB, `shader-utils.ts` 1.3KB, 색 파싱 1.5KB, 색공간 1.0KB, sizing 0.4KB → **약 15KB gz**(minify하면 줄어듦) [inf].
- 노이즈 텍스처(`get-shader-noise-texture.ts` 17.7KB gz, base64 PNG라 압축 안 됨): dot-orbit, god-rays, grain-gradient 등 사용 셰이더에만 붙는다.
- 셰이더(gz): mesh-gradient 2.0, grain-gradient 3.6, static-mesh-gradient 2.3, static-radial-gradient 3.0, warp 2.3, swirl 2.0, neuro-noise 1.5, simplex-noise 1.6, perlin-noise 2.4, waves 1.6, dot-grid 1.9, god-rays 2.3, metaballs 1.9, voronoi 2.2, smoke-ring 2.2, spiral 2.6, color-panels 2.9, dithering 3.2, pulsing-border 3.6, paper-texture 6.8, liquid-metal 8.5, gem-smoke 8.2, heatmap 5.0 KB.
- → mesh-gradient 하나 + React 래퍼면 **약 20KB gz 안쪽** [inf].

### 2.6 Apache-2.0 의무
- `LICENSE`(Apache 2.0 전문), `NOTICE` = "Copyright Lost Coast Labs, Inc. (http://paper.design) / Powered by Paper Shaders: https://shaders.paper.design". 두 npm 패키지 모두 `files`에 LICENSE와 NOTICE를 넣는다.
- README: 최종 제품에서는 "without visible attribution" 사용이 가능하다. 다른 셰이더 라이브러리나 도구로 재배포하면 "preserve the included LICENSE and NOTICE files", 가시적 크레딧은 "appreciated"(의무 아님).
- Apache-2.0 §4 요약: 사본에 라이선스를 동봉하고, 수정한 파일에는 변경 고지를 달고, 소스의 저작권/특허/귀속 고지를 유지하고, NOTICE가 있으면 그 내용을 NOTICE·문서·화면 중 한 곳에 포함한다. §3에 특허 라이선스와 특허 소송 시 종료 조항이 있다.
- **Pottery 적용:** 래퍼가 npm 패키지를 import만 하면 LICENSE와 NOTICE는 패키지와 함께 설치되므로 추가 의무가 거의 없다. **GLSL을 레지스트리 파일로 복사(vendoring)하면** Pottery가 "셰이더 도구"로서 재배포하는 셈이므로 LICENSE와 NOTICE를 같이 복사하고 수정 고지를 달아야 한다 → vendoring하지 않는다 [inf].

### 2.7 SSR
- `shaders-react/src/index.ts`가 `'use client'`다. 컴포넌트는 서버에서 `<div style>`만 렌더하고, 캔버스는 `useEffect`의 `initShader()`에서 만든다. `getShaderNoiseTexture()`는 `typeof window === 'undefined'`이면 `undefined`이고, mount는 `undefined` uniform을 건너뛴다("This allows the shader mount to still take up space during server rendering").
- CHANGELOG: "Improved RSC and SSR handling", "Removed an unnecessary SSR warning". 서버 HTML에는 캔버스가 없다 → **포스터를 같은 div의 배경이나 자식으로 서버에서 그려야 첫 페인트가 빈칸이 아니다.**
- 하이드레이션: 캔버스는 React 밖에서 `prepend`되므로 React 트리와 충돌하지 않는다 [inf].

### 2.8 WebGL2가 없을 때
- React `ShaderMount`의 `initShader`는 async이고 `useEffect`에서 await 없이 호출된다 → 생성자 throw가 **unhandled promise rejection**이 된다. `onError`/`onUnavailable` 콜백이 없다. div는 그대로 남는다(배경을 주지 않으면 빈칸).
- 셰이더 컴파일이 실패하면 `console.error('An error occurred compiling the shaders: …')`이고, 프로그램 null 이후 `getAttribLocation(null)`이 throw할 것이다 [inf].
- Pottery verify는 `pageerror`를 `exception`(error)으로, console error를 `console`(warn)로 기록한다(`packages/dashboard/server/verify.ts:398-401`) → **래퍼는 마운트 전에 WebGL2를 탐지하고(임시 canvas `getContext('webgl2')`, 결과 캐시) 없으면 Paper를 마운트하지 않는다.**
- 컨텍스트 소실(`webglcontextlost`)도 처리하지 않는다(grep 0건) → 래퍼가 캔버스에 리스너를 달아 포스터로 되돌린다 [inf].

---

## 3. 그 밖의 선택지(요약)

| | 적합한 경우 | 비용 | 결정성 | headless 테스트 |
|---|---|---|---|---|
| **ShaderGradient** (`@shadergradient/react`, MIT) | 3D 메시 그라디언트 하나("Stripe 풍") | peer `three >=0.150`, `@react-three/fiber >=8`, `three-stdlib`, `camera-controls`, `@react-spring/three` → three+R3F 수백 KB [inf] | `animate='off'` + `uTime` prop으로 고정(`Mesh/Materials.tsx`: `useFrame`에서 `uTime.value = elapsed`, `animate`에 따라 로컬 clock start/stop) | WebGL(three) → SwiftShader로 가능 [inf]. `lightType='env'`면 HDR을 `defaultEnvBasePath = 'https://ruucm.github.io/shadergradient/ui@0.0.0/assets/hdr/'`에서 받는다(`src/consts.ts`) → **하드와이어된 제3자 호스트**, `envBasePath`로 자체 호스팅 필요. `ShaderGradientCanvas` props: `pixelDensity`(기본 1), `lazyLoad`(기본 true), `threshold`, `rootMargin`, `preserveDrawingBuffer`, `powerPreference`, `fov`. `control='query'` + `urlString`은 shadergradient.co 설정 URL을 파싱한다. Next 15 App Router는 R3F v9 + React 19가 필요하다(README 호환표). |
| **OGL** (Unlicense, 1.0.11, 마지막 커밋 2025-04) | 레시피가 직접 GLSL을 소유하고 3D보다 2D 풀스크린 패스가 주일 때 | 작음(코어 Renderer/Program/Mesh), `sideEffects:false` | 시간 uniform을 직접 넘기므로 완전 통제 | `src/core/Renderer.js:43-45`가 `webgl2` → `webgl` 폴백 → SwiftShader로 가능. 유지보수 활동이 낮다 [inf]. |
| **R3F + drei** (MIT) / three `WebGPURenderer` + TSL | 진짜 3D 씬, 모델, 포스트프로세싱, 인터랙션 | three 코어 + R3F 큼 [inf]. TSL/WebGPU는 `three/webgpu` entry, WebGPU가 없으면 WebGL2 백엔드로 폴백 [inf: three 문서 기준, 이번에 클론하지 않음] | R3F `frameloop="never"`/`"demand"` + `advance(timestamp)`/`invalidate()`로 결정적 프레임 [inf] | WebGL 경로는 SwiftShader로 가능. WebGPU 경로는 headless에서 adapter가 불확실(4.6). 앰비언트 배경에는 과하다. |
| **raw WebGL (~100줄)** | 셰이더 1~2개를 Pottery가 직접 소유하고 의존성 0을 원할 때 | 2~3KB | 완전 통제 | 가능. 다만 Paper가 이미 처리한 것을 다시 짜야 한다: precision 치환, DPR·줌·`devicePixelContentBoxSize`, 컨텍스트 소실, 가시성 정지, 텍스처 premultiply. |

raw WebGL 최소 계약(참고 스케치, [inf]): `getContext('webgl2')` → 풀스크린 삼각형 → `uniform float u_time; uniform vec2 u_resolution;` → `render(t)`는 `t`를 인자로 받는 순수 함수(래퍼가 still이면 `render(stillMs)` 한 번, live면 rAF에서 누적 시간) → `ResizeObserver` + DPR 상한 → `IntersectionObserver` + `visibilitychange`로 정지 → `webglcontextlost`면 포스터. 사실상 Paper `ShaderMount`의 축약판이라 따로 둘 이유가 약하다.

SFX SKILL.md는 반대 방향의 규칙도 준다: "Don't install `three`, `@react-three/fiber`, `ogl` or write raw WebGL for an effect a component covers." Pottery 스킬도 같은 취지("레시피가 덮는 효과에 three/R3F/OGL을 들이지 말 것")를 Paper 기준으로 가져갈 만하다.

---

## 4. 테스트: 결정적이고 스크린샷이 안정적인 셰이더 검증

### 4.1 headless Chromium에 WebGL2가 있나 — 있다(SwiftShader)
- Pottery verify는 `playwright[engine].launch()`를 인자 없이 부른다(`packages/dashboard/server/verify.ts:473`). 설치된 `playwright-core@1.65.2`의 `chromiumSwitches`(`lib/coreBundle.js`, "packages/playwright-core/src/server/chromium/chromiumSwitches.ts")에 **`"--enable-unsafe-swiftshader"`**가 기본으로 들어 있다(주석 "See https://issues.chromium.org/issues/40277080"). 브라우저는 Chromium 159.0.8154.6이다(`browsers.json`).
  → GPU가 없는 CI에서도 WebGL/WebGL2가 SwiftShader(CPU)로 돈다 [inf: SwiftShader가 GLES3/WebGL2를 지원한다는 점은 Chromium 동작 지식. 실제 `getContext('webgl2')` 프로브로 확인 권장].
- `--use-gl=swiftshader`/`--use-angle=swiftshader`는 따로 줄 필요가 없다 [inf]. 명시하려면 `launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })`.
- `--force-color-profile=srgb`도 기본이다 → 색 관리 차이로 인한 픽셀 흔들림이 줄어든다.
- WebKit/Firefox(`full` 세트): headless WebGL 지원은 엔진·OS마다 다르다 [inf] → 프로브 결과를 `notChecked`나 포스터 기대값으로 처리한다.

### 4.2 WebGPU는 headless에서?
- Playwright 기본 스위치에 WebGPU 관련 플래그는 없다. `navigator.gpu` 자체는 보안 컨텍스트(`127.0.0.1` 포함)면 노출되지만, GPU 없는 headless에서 `requestAdapter()`가 null일 가능성이 높다 [inf].
- 소프트웨어 어댑터 후보 플래그: `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader`(Linux는 `--enable-features=Vulkan` 추가) [inf: 버전 의존, 반드시 프로브].
- → SFX(WebGPU 전용)는 Pottery CI에서 "포스터로 폴백"만 검증될 가능성이 크다. 이것이 SFX를 기본 엔진으로 두지 않는 이유 중 하나다.

### 4.3 결정성을 얻는 방법(우선순위 순)
1. **래퍼 still 모드(권장).** verify가 조건마다 `context.addInitScript(() => { window.__POTTERY_STILL__ = true })`를 넣는다(또는 프리뷰 URL에 `&still=1`). 래퍼는 이를 보고 Paper에 `speed={0} frame={stillFrame}`을 준다 → rAF 루프가 없고, `setFrame`이 동기 렌더한다. SFX라면 `renderFrame({deltaSeconds: stillFrame/1000})`를 한 번 부른다. `motion:reduce` 조건은 별도 플래그 없이 같은 경로를 탄다(`reducedMotion: 'reduce'`가 이미 context 옵션, `verify.ts:390`).
2. **`page.clock`.** Playwright 시계 주입 소스(`coreBundle.js` 12933행 부근 `ClockController`)는 `requestAnimationFrame`, `cancelAnimationFrame`, `requestIdleCallback`, `performance.now`(fakePerformance)를 가짜로 바꾼다. `clock.install()` → `clock.pauseAt()` → `clock.runFor(ms)`로 rAF 기반 `u_time`을 통제할 수 있다. **주의:** Pottery `SETTLE`(`verify.ts:272`)은 `requestAnimationFrame`과 `performance.now()` 데드라인 루프라, 시계를 멈춘 상태에서 돌리면 끝나지 않는다 → verify 전역에는 쓰지 말고 개별 테스트에서만 쓴다.
3. **rAF shim.** `addInitScript`로 `requestAnimationFrame = cb => setTimeout(() => cb(FIXED_T), 0)`. 가능하지만 앱 전체 rAF(Base UI 포함)를 건드리므로 비권장.
- 남는 비결정 요인 [inf]:
  - SwiftShader와 실제 GPU의 부동소수 차이 → 베이스라인은 같은 러너/컨테이너에서 만든다.
  - DPR: Paper 기본 `minPixelRatio=2`라 DPR1 뷰포트에서도 2배 해상도로 렌더 → CPU 래스터가 느리고 다운샘플 차이가 생긴다 → still 모드에서는 `minPixelRatio=1`로 고정한다.
  - SFX 모바일 변형(1.1).
  - `fullPage` 스크린샷 중 뷰포트 리사이즈 → `ResizeObserver` → 재렌더(still이면 같은 그림).
- `page.screenshot({ animations: 'disabled' })`는 CSS 애니메이션과 트랜지션만 멈춘다. 캔버스는 멈추지 않는다.

### 4.4 빈 캔버스 감지
- **페이지 안(WebGL, Paper):** still 모드에서 `el.paperShaderMount.setFrame(f)` 직후 같은 태스크에서 `canvas.toDataURL()`을 읽는다. 동기 렌더 직후라 `preserveDrawingBuffer:false`여도 버퍼가 유효하다 [inf]. 그다음 `Image` → 2D canvas 축소(예: 32×32) → 휘도 표준편차와 고유색 수를 계산해 "단색 또는 투명 = blank"로 판정한다.
- **노드 쪽(엔진 무관, 권장):** `locator('[data-ambient-canvas]').screenshot()` PNG를 디코드(pngjs 등)해 같은 통계를 낸다. 포스터 색이나 컨테이너 배경과 같으면 blank로 본다. Pottery `VerifyFinding.kind`에 `"blank"`를 추가할 만하다.
- 래퍼는 첫 정상 프레임 뒤에 `data-state="live"|"still"`, 실패하면 `"unavailable"`, SSR/대기 중이면 `"poster"`를 단다 → 테스트는 상태와 픽셀을 함께 단언한다. 예: `motion:reduce` → `still`, `gpu:none` → `unavailable`, 그리고 포스터가 보여야 한다.
- axe 한계: 캔버스나 배경 이미지 위 텍스트의 `color-contrast`는 axe가 판정하지 못하고 incomplete로 둔다 [inf] → 텍스트를 얹는 레시피는 scrim 토큰을 필수로 하거나 스크린샷 픽셀로 대비를 잰다.

### 4.5 FPS와 long task 측정
- 페이지 안: `PerformanceObserver({type:'long-animation-frame', buffered:true})`(LoAF), `'longtask'`. rAF 카운터를 2초 돌려 FPS를 잰다. Paper는 rAF 콜백 하나라 메인 스레드 비용은 작고, 비용은 GPU 쪽이다.
- CDP: `page.context().newCDPSession(page)` → `Performance.getMetrics`(TaskDuration, ScriptDuration), 또는 `browser.startTracing({categories:['gpu','devtools.timeline']})` [inf].
- SFX: `getPerformanceStats()`, `profileGpu()`(timestamp-query 필요)가 있지만 공개 React API로는 닿지 않는다.
- **SwiftShader 수치는 실제 성능이 아니다**(CPU 래스터). 회귀 비교(같은 러너의 상대값)나 "rAF 루프가 돌지 않음"(reduced motion, 화면 밖, `document.hidden`) 같은 **행위 단언**에만 쓴다. 예: reduced motion에서 1초 동안 래퍼 rAF 호출 0회. 실제 성능은 GPU 러너에서 headed `channel:'chrome'`로 따로 잰다 [inf].

### 4.6 무GPU 폴백 강제
- **권장: 컨텍스트 단위 init script**(재실행 불필요, 엔진 무관, Pottery 조건 모델과 맞음):
  ```js
  await context.addInitScript(() => {
    const block = /^(webgl2?|experimental-webgl|webgpu)$/;
    for (const C of [HTMLCanvasElement, globalThis.OffscreenCanvas].filter(Boolean)) {
      const orig = C.prototype.getContext;
      C.prototype.getContext = function (type, ...rest) { return block.test(type) ? null : orig.call(this, type, ...rest); };
    }
    Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true });
  });
  ```
  → Pottery `POTTERY_AXES`(`verify.ts:112`)에 `{ gpu: 'none' }` 축을 추가하고, 기대값을 "`data-state=unavailable` + 포스터 보임 + `pageerror` 0"으로 잡는다.
- 런치 플래그 대안: `--disable-3d-apis`(WebGL 차단) [inf]. `--disable-gpu`만으로는 SwiftShader 폴백 때문에 WebGL이 남을 수 있다 [inf]. 브라우저 단위라 조건마다 재실행해야 한다 → 비권장.

---

## 5. 권고

### 5.1 어떤 라이브러리를
- **v1 `ambient-canvas` = Paper 단일 엔진.** 근거:
  - WebGL2라 headless SwiftShader에서 바로 검증된다.
  - `frame`/`speed`로 결정적 still을 만든다.
  - 의존성 0, 셰이더당 수 KB.
  - 텔레메트리·원격 호출이 없다(인라인 노이즈 텍스처).
  - 가시성 정지가 내장돼 있다.
  - Apache-2.0은 npm import만으로 충족된다.
  - 프리셋이 `ShaderPreset` 데이터로 export돼 닫힌 목록을 만들기 쉽다.
- **SFX는 v1에서 제외하고, 나중에 별도 opt-in 아이템(`ambient-canvas-webgpu`)으로 검토한다.** 조건:
  - `createRendererFromJSON` 경로만 쓴다(텔레메트리 없음, frame-lock).
  - 허용 목록은 generator 계열이고 폰트·미디어 컴포넌트를 금지한다.
  - `getWebGPUSupport()`가 실패하면 Paper나 포스터로 폴백한다.
  - CI에서는 WebGPU 프로브 결과에 따라 `notChecked`로 보고한다. (§7 이후: 새 헤드리스 + SwiftShader로 검증할 수 있으므로 `notChecked` 대신 실제 검사를 돌린다.)
- 래퍼 API는 엔진 중립으로 설계해 어댑터만 바꿀 수 있게 한다.
- ShaderGradient, R3F, OGL은 레시피 기본값에서 뺀다. 3D 씬이 필요한 제품은 별도 레시피(예: `scene-3d`)로 다룬다.

### 5.2 래퍼 props 초안
```ts
type AmbientPreset = /* 레지스트리 파일의 닫힌 union */
  | 'mesh-gradient/default' | 'mesh-gradient/ink' | 'mesh-gradient/purple' | 'mesh-gradient/beach'
  | 'grain-gradient/wave' | 'static-mesh-gradient/sea' | 'static-radial-gradient/radial'
  | 'warp/kelp' | 'neuro-noise/ghost' | 'god-rays/ether' | 'dot-grid/wallpaper' | 'waves/groovy' /* … */;

interface AmbientCanvasProps extends Omit<React.ComponentProps<'div'>, 'color'> {
  preset: AmbientPreset;                       // 필수, 닫힌 목록
  colors?: `--${string}`[];                    // 토큰 CSS 변수만. 런타임에 sRGB로 해석, 테마 변경 시 재해석
  poster: { src: string; position?: string } | 'tokens';  // 필수. 'tokens' = 같은 색으로 CSS 그라디언트
  motion?: 'auto' | 'still' | 'paused';        // auto: prefers-reduced-motion이면 still
  stillFrame?: number;                         // ms, still/reduced motion/테스트용(프리셋 기본값 있음)
  pauseControl?: 'auto' | 'always' | 'none';   // auto: 움직이는 프리셋이면 버튼 렌더(WCAG 2.2.2)
  quality?: 'low' | 'medium' | 'high';         // → minPixelRatio/maxPixelCount (아래)
  lazy?: boolean | { rootMargin?: string };    // 기본 true: 뷰포트 근처에서만 WebGL 컨텍스트 생성
  label?: string;                              // 있으면 role="img" aria-label, 없으면 aria-hidden(장식)
  onUnavailable?: (reason: 'no-webgl2' | 'context-lost' | 'compile-failed') => void;
}
```
- quality 매핑 [inf]: low `{minPixelRatio:1, maxPixelCount:1280*720}`, medium `{1, 1920*1080}`(기본), high `{2, 1920*1080*4}`(Paper 기본값). `(pointer: coarse)`이거나 `navigator.connection.saveData`면 한 단계 내린다.
- 상태: 컨테이너에 `data-state="poster|live|still|paused|unavailable"`와 `data-motion`. 포스터에서 캔버스로 바뀔 때의 페이드는 **CSS**(`[data-state=live] canvas { opacity:1; transition: opacity var(--motion-duration-…) var(--motion-ease-out) }`)로 하고, reduced motion이면 즉시 바꾼다 → 모션 정책("CSS on Base UI data attributes + motion tokens")과 맞는다. Motion 라이브러리는 필요 없다.
- 일시정지 버튼: Base UI `Toggle`, 문자열은 en/ko 둘 다("Pause background animation" / "배경 애니메이션 일시정지", 재생 반대). 상태는 `aria-pressed`로 표시한다. 텍스트 위 위치는 토큰 스페이싱을 쓴다. WCAG 2.2.2(Pause, Stop, Hide)는 자동 시작하고 5초를 넘게 움직이며 다른 콘텐츠와 함께 보이는 움직임에 일시정지 수단을 요구한다 → 움직이는 프리셋은 기본으로 버튼을 렌더한다. 사용자 선택은 `localStorage`에 기억하지 않는다(정책 결정 필요, [inf]).
- 가드: 페이지당 live 인스턴스 상한(예: 2). Chrome의 활성 WebGL 컨텍스트 상한(약 16)과 비용 때문이다 [inf]. 마운트 전 WebGL2 프로브, `webglcontextlost`면 포스터, `dispose`는 언마운트 시 Paper가 처리한다.
- 서버에서는 포스터만 렌더하고, 캔버스는 hydrate 뒤 lazy로 붙인다. 버전은 `@paper-design/shaders-react`를 정확히 고정한다(0.0.x 브레이킹 정책).

### 5.3 에이전트 스킬(`ambient`/`motion` 스킬 하위 규칙) 초안
- "앰비언트 배경은 `<AmbientCanvas>`로만 만든다. `@paper-design/shaders-react`를 페이지에서 직접 import하지 않는다."
- "`preset`은 `ambient-presets.ts`의 목록에서 고른다. 목록에 없는 프리셋, 셰이더, prop을 지어내지 않는다(타입 오류가 난다). GLSL/WGSL을 쓰지 않는다. three, R3F, OGL, ShaderGradient를 설치하지 않는다."
- "색은 `colors`에 디자인 토큰 변수만 넘긴다. hex를 하드코딩하지 않는다."
- "`poster`는 항상 넣는다. 원격 URL을 쓰지 않는다(로컬 에셋 또는 `'tokens'`)."
- "위에 텍스트를 올리면 scrim 토큰을 함께 쓰고, `lang:ko`와 `colorScheme:dark` 스크린샷에서 대비를 눈으로 확인한다."
- "쓰는 곳: 히어로, 인증, 빈 상태, 마케팅 섹션. 대시보드, 폼, 표, 모달 안에는 넣지 않는다. 한 화면에 하나만 쓴다."
- "검증: `pottery verify`에서 `motion:reduce`는 정지 프레임이고 일시정지 버튼은 없거나 비활성, `gpu:none`(추가 축)은 포스터, `viewport:360 input:touch`는 `quality` 강등 후 잘림이나 넘침이 없는지 본다."
- 문서 출처: SFX처럼 원격 docs(`Accept: text/markdown`)에 기대지 않는다. 프리셋 목록과 props는 레지스트리에 함께 복사되는 `ambient-presets.ts`(+ JSDoc의 en/ko 설명)가 단일 출처다 → 오프라인과 버전 일치가 보장된다.

---

## 6. 열린 질문과 추가 확인 필요 [inf]
- Pottery verify 환경에서 `getContext('webgl2')` 실측 프로브(Windows 로컬 / Linux CI), WebKit·Firefox headless WebGL 지원 여부.
- Playwright `hasTouch: true`가 `(pointer: coarse)` 미디어 쿼리를 맞추는지(SFX 모바일 변형과 Pottery `quality` 강등에 영향).
- Paper `toDataURL` 동기 판독이 SwiftShader에서 안정적인지, 아니면 노드 쪽 PNG 분석만 쓸지.
- WCAG 2.2.2 대응을 "버튼 상시 노출"로 할지 "5초 후 자동 정지 + 재생 버튼"으로 할지(제품 결정).
- SFX를 2차 어댑터로 붙일 때 실제 번들 크기 측정(`shaders/core` + 컴포넌트 1~2개), WebGPU CI 프로브 플래그 확정.

## 실측 (2026-12-10, Pottery verify와 같은 Playwright 1.65.2 / Chromium headless, 기본 launch)

| 컨텍스트 | WebGL2 | 렌더러 | WebGPU | `(pointer: coarse)` | `(pointer: fine)` | `(hover: hover)` |
| --- | --- | --- | --- | --- | --- | --- |
| 기본(1280, 마우스) | 됨 | ANGLE / Vulkan / SwiftShader | `navigator.gpu` 없음 | false | true | true |
| `hasTouch` + 360px | 됨 | 같음 | `navigator.gpu` 없음 | true | false | false |

- 열린 질문 1(헤드리스 WebGL2)은 해소: SwiftShader로 WebGL2가 돈다. Paper Shaders는 verify에서 실제로 그려진다.
- ~~WebGPU는 헤드리스에 아예 없다.~~ **정정(같은 날 재측정, §7):** 이 프로브는 `page.setContent`로 `about:blank`에서 돌아서 보안 컨텍스트가 아니었다. `http://127.0.0.1` 페이지에서는 `navigator.gpu`가 있다. 기본 헤드리스 셸은 어댑터를 주지 않지만, 새 헤드리스 모드(`channel: "chromium"`)는 WebGPU를 렌더한다. 결론: SFX는 verify에서 기본 설정으로는 폴백만 보이고, 브라우저 실행 옵션을 바꾸면 검증할 수 있다.
- 열린 질문 2(`hasTouch`가 coarse pointer를 켜는지)도 해소: 켠다. `viewport:360 input:touch` 조건에서 `pointer:fine` 게이트 효과(magnetic, tilt, cursor)가 꺼진 상태를 검증할 수 있다.

---

## 7. 추가 조사: shaders.com과 TypeGPU (2026-12-10 오후)

사용자 요청으로 SFX를 다시 봤다. 근거는 세 가지다. 공식 문서(quickstart, components, guide, license, check), 같은 클론(`2ec1d92`, 원격과 차이 없음), 스크래치 폴더에 설치한 npm `shaders@5.0.1`과 `@paper-design/shaders@0.0.84`를 esbuild로 묶어 Playwright 1.65.2(Chromium 159.0.8154.6)에서 직접 렌더한 결과다. 프로브 스크립트는 `scratchpad/gpu-probe.mjs`, `scratchpad/sfx-run/render-probe.mjs`에 있다.

### 7.1 TypeGPU를 어떻게 쓰는가
- SFX 엔진(`packages/core/src/gpu/**`)은 `typegpu 0.12.11` 위에 있다. `tgpu` 루트, `typegpu/data` 스키마, `typegpu/std` 함수를 쓰고, `typegpu`의 직접 import는 `src/gpu/` 안으로만 제한돼 있다(`contract.ts` 주석). 컴포넌트는 TS로 쓴 셰이더 함수이고, TypeGPU가 **브라우저에서 런타임에** WGSL을 생성한다.
- TypeGPU(Software Mansion, MIT, GitHub 약 3.4k 스타)는 "WebGPU용 TypeScript 툴킷"이다. 문서와 저장소 어디에도 WebGL 백엔드나 폴백이 없다. 그러니 SFX의 WebGPU 전용은 설계상 바뀌기 어렵다 [inf: 로드맵은 확인하지 않음].
- 공식 문서의 폴백 문장은 "WebGPU가 없으면 캔버스가 투명하게 남고 페이지는 정상 동작한다"는 취지다(`/docs/guide`). 서버 렌더는 하지 않는다(`'use client'`, `ClientOnly`).
- 컴포넌트는 9개 그룹 200개 이상이다. Fills 55, Shapes 16, Shape Effects 24, Stylize 31, Interactive 16, Distortions 22, Transitions 13, Blurs 9, Adjustments 14. `<Shader>` 하나가 캔버스 하나를 만들고 자식 컴포넌트를 레이어로 쌓는다.
- 라이선스: 엔진, 컴포넌트, 프레임워크 바인딩, CLI는 MIT(`/license` 2절). Pro 라이브러리와 데스크톱 앱은 계정과 플랜이 필요하다. 텔레메트리는 `disableTelemetry`로 끄고, DNT를 존중한다.

### 7.2 번들 크기(esbuild, minify, gzip -9)

| 진입점 | min | gzip | 비고 |
| --- | ---: | ---: | --- |
| Paper `ShaderMount` + `meshGradient` | 22 KB | **7 KB** | 의존성 없음 |
| SFX `shaders/react` `<Shader><MeshGradient/>` | 1,489 KB | 420 KB | React·ReactDOM 포함. React만 따로 묶으면 223 KB / 69 KB → **SFX 몫 약 1.27 MB / 350 KB** |
| SFX `shaders/js` `createShader` | 2,941 KB | 843 KB | `getAllShaders()`로 모든 컴포넌트 등록 → 트리 셰이킹 안 됨 |
| SFX `shaders/core` `createRendererFromJSON` | 2,930 KB | 839 KB | 같은 이유 |

React 경로 내역(min): `core/source-*.js` 848 KB가 TypeGPU 런타임이다(`CodegenState`, `tinyest`, WGSL 생성기). `library-*` 167 KB, `core/index` 145 KB, `transformations-*` 86 KB, MeshGradient 자체는 약 4 KB. **비용의 대부분이 컴포넌트가 아니라 TypeGPU 코드 생성기에서 나온다.** 그래서 컴포넌트를 하나만 써도 크기가 거의 줄지 않는다.

### 7.3 헤드리스 렌더 실측(127.0.0.1 페이지, 320×200)

| 브라우저 실행 | WebGPU 어댑터 | Paper | SFX core(frame-lock) | SFX js / react |
| --- | --- | --- | --- | --- |
| 기본(headless shell, Pottery verify 현재 설정) | 없음(`no-adapter`) | 렌더됨, 반복 동일 | 투명(흰 배경 그대로) | js는 `onError("no-adapter")`, react는 `onUnavailable` 경로, 둘 다 투명 |
| shell + `--enable-unsafe-webgpu` | SwiftShader(fallback) 있음 | 렌더됨 | — | 캔버스 구성 단계에서 `OperationError: A valid external Instance reference no longer exists` |
| `channel: "chromium"`(새 헤드리스) | 이 PC의 실제 GPU(Intel gen-12lp) | 렌더됨 | 렌더됨, 반복 동일 | 렌더됨, 반복 다름(벽시계) |
| 새 헤드리스 + `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader` | SwiftShader(fallback) | 렌더됨, 위와 같은 해시 | 렌더됨, 반복 동일 | 렌더됨, 반복 다름 |

- 외부 요청 0건, SFX 콘솔 오류 0건(127.0.0.1이라 텔레메트리 조건도 꺼짐). Paper 콘솔 오류 1건은 favicon 404다.
- 새 헤드리스는 기본으로 실제 GPU를 잡는다. 기계마다 결과가 달라지므로 검증에서는 `--use-webgpu-adapter=swiftshader`로 고정해야 한다. Paper(WebGL2)는 두 경우 해시가 같았다. WebGL은 새 헤드리스에서도 SwiftShader를 쓴다 [inf: 해시 일치로 추정].
- 결정성: Paper `speed=0, frame=N`과 SFX core `renderFrame({deltaSeconds})`는 반복해도 같다. SFX js/react는 공개 API로 시간을 고정할 수 없다.

### 7.4 SFX의 API 공백(래퍼 관점)
- React `<Shader>` props: `disableTelemetry`, `colorSpace`, `toneMapping`, `isPreview`, `onReady`, `onUnavailable`, `style`, `className`. **정지, 고정 프레임, 모션 줄이기 prop이 없다.** dist에도 `prefers-reduced-motion` 처리가 없다.
- `shaders/js` 인스턴스는 `pause()`/`resume()`/`update()`/`resize()`/`destroy()`/`getFailureReason()`이 있다. 고정 프레임은 없다.
- 고정 프레임은 `shaders/core`의 frame-lock뿐인데, 이 경로는 모든 컴포넌트를 등록해 gzip 약 840 KB다.
- 즉 "작은 번들 + 정지·정지 프레임"을 동시에 얻는 공개 경로가 없다. 래퍼가 그 사이를 메우려면 SFX 내부 API에 기대야 한다.

### 7.5 Pottery에 주는 결론
1. **기본 엔진은 계속 Paper.** 결정적 이유가 바뀌었다. 전에는 "헤드리스에서 WebGPU가 안 된다"였지만, 지금은 **크기(7 KB 대 350 KB 이상)와 정지·모션 줄이기 API의 부재**다. 앰비언트 배경 하나에 TypeGPU 코드 생성기를 싣는 것은 Pottery의 "기본은 가볍게" 원칙과 맞지 않는다.
2. **SFX는 "표현력이 필요한 제품용 opt-in 엔진"으로 남긴다.** 검증할 수 있게 됐으므로 계획은 이렇게 바꾼다.
   - 이름은 `ambient-canvas-webgpu`(또는 엔진 어댑터 `engine="sfx"`). `weight: heavy`, 페이지당 하나.
   - `shaders/js`를 쓰고 `pause()`로 정지 버튼과 모션 줄이기를 구현한다. 모션 줄이기 상태에서는 아예 마운트하지 않고 포스터를 보여 준다(고정 프레임 API가 없으니 정지 프레임 대신 포스터). 단 이 경로는 모든 컴포넌트를 싣는다는 문제가 있어서, 채택 전에 React 경로 + 내부 API 사용 여부를 다시 판단한다.
   - 허용 목록: Fills·Adjustments·Blurs 중 미디어·폰트·커서가 필요 없는 것. `Text`/`Ascii`(Google Fonts), `ImageTexture`/`VideoTexture`(원격 샘플 기본값), Interactive 그룹, Pro 프리셋, `<Preview>`는 금지.
   - `disableTelemetry`를 항상 켠다.
3. **verify에 WebGPU 조건을 넣을 수 있다.** `gpu:webgpu` 축을 `immersive` 스토리에만 두고, 그 조건에서만 두 번째 브라우저를 `channel: "chromium"` + `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader`로 띄운다. 기존 조건은 지금의 headless shell을 그대로 쓴다(스크린샷 기준선을 흔들지 않기 위해). CI(Linux)에서도 같은 플래그로 되는지는 확인해야 한다 [inf].
4. **이전 실측 방식의 교훈:** WebGPU처럼 보안 컨텍스트가 필요한 API는 `about:blank`/`setContent`로 재면 안 된다. verify는 127.0.0.1에서 돌므로 실제 조건과 같은 출처에서 재야 한다.
