# 셰이더 도구의 합성·성능·안정성 관행: Pottery 자체 WebGL2 이펙트 엔진을 위한 외부 조사 (조사일 2026-12-10)

목적: 성숙한 셰이더 도구가 이펙트를 어떻게 합치고, 빠르고 안정적으로 유지하는지 정리한다. GLSL은 직접 쓰고, 여기서는 방법·분류·수치만 가져온다.
표기: 출처 URL은 사실마다 괄호로 단다. 출처가 직접 말하지 않은 추론은 **[inf]**. 마케팅 주장은 "주장"이라고 적는다.
관련 내부 노트: `shader_libraries.md`(SFX/Paper Shaders 코드 조사), `shader_cost_probe.md`(실측).

---

## 1. LYGIA: 모듈 분류, 주력 함수, 라이선스

### 1.1 모듈 분류
README의 최상위 폴더(https://github.com/patriciogonzalezvivo/lygia):
- `math/` 일반 수학 함수와 상수 · `space/` 좌표 공간 연산(회전, 스케일, 극좌표 등) · `color/` 블렌드 모드, 팔레트, 색공간 변환, 톤매핑 · `animation/` 이징 · `generative/` random·noise · `sdf/` 부호 거리 함수 · `draw/` 숫자, stroke, fill 같은 그리기 · `sample/` 샘플링 연산 · `filter/` 블러, mean/median · `distort/` 왜곡 샘플링 · `lighting/` forward/deferred/raymarching 조명 모델 · `geometry/` 교차와 AABB · `morphological/` dilation, erosion, alpha fill, Poisson fill · `simulate/`.
- 설계: 파일 하나에 함수 하나("each file holds one function")이고 `#include "lygia/..."`로 끌어온다. `#define`으로 동작을 바꾼다. 예: `GAUSSIANBLUR_2D`, `GAUSSIANBLUR_SAMPLER_FNC`를 `sample/clamp2edges`로 교체(README, https://raw.githubusercontent.com/patriciogonzalezvivo/lygia/main/README.md).
- 언어: GLSL, HLSL, MSL, WGSL, CUDA. WESL 흔적도 있다. include 해석은 로컬 클론·서브모듈, 번들러 플러그인(Vite/esbuild/webpack), 또는 `lygia.xyz/resolve.js`의 `resolveLygia()`로 한다(같은 README).

### 1.2 배경용 주력 함수
`generative/` 목록(https://github.com/patriciogonzalezvivo/lygia/tree/main/generative): `random`, `srandom`, `snoise`(simplex), `cnoise`(classic Perlin), `pnoise`(periodic Perlin), `gnoise`(gradient/value 계열), `noised`(해석적 미분 포함 noise), `psrdnoise`(주기·회전 simplex, flow noise에 쓴다), `fbm`, `curl`, `worley`, `voronoi`, `voronoise`, `wavelet`, `gerstnerWave`.
- 배경 주력 [inf]: `snoise`/`gnoise` 기반 `fbm`(안개·구름·메시 그라데이션 왜곡), `curl`(흐르는 유체 느낌. 입자나 UV advection), `worley`/`voronoi`(셀, 코스틱, 유리 파편), `psrdnoise`(회전으로 흐르는 질감), `noised`(조명·법선용 미분).

### 1.3 라이선스: 정확히
- README: **Prosperity License와 Patron License의 이중 라이선스**. 후원자와 기여자는 Patron License에 자동 추가되어 Prosperity의 비상업 조항을 무시할 수 있다. 특정 버전에 묶인 영구 상업 라이선스도 따로 있다(https://raw.githubusercontent.com/patriciogonzalezvivo/lygia/main/README.md).
- LICENSE.md 본문은 **Prosperity Public License 3.0.0**이다. 비상업 사용은 자유이고, 상업 사용은 **30일 시험 사용**까지만 된다. 회사 단위로 시험 기간은 한 번이다(https://github.com/patriciogonzalezvivo/lygia/blob/main/LICENSE.md).
- Patron License 1.0.0: 결제 플랫폼에서 정기 후원 중일 때만 유효하다. 문구는 "continue only while you qualify as a patron". 후원이 끊기면 상업 권리도 끝난다. 실질적 부가 기능이 있는 앱 안에서는 재라이선스할 수 있다(https://unpkg.com/resolve-lygia@1.0.4/LICENSE.md). GitHub Sponsors 티어는 개인 $8/월, 회사 $100·$300·$500/월로 보고된다(https://www.github.com/sponsors/patriciogonzalezvivo, 검색 요약 기준. 직접 확인은 안 함).
- 예외: `color/mixBox.*`는 Secret Weapons 저작물로 별도 비상업 라이선스다(검색 결과 기준. https://socket.dev/npm/package/lygia).
- **결론**: Pottery는 상업 제품이고, 생성 코드를 사용자 사이트로 재배포한다. 그러므로 **LYGIA 소스를 벤더링하거나 복사하면 안 된다**. 가능한 길은 (a) 상시 후원 또는 버전 고정 상업 라이선스를 사고 재배포 조건(Patron의 "larger application" 조항)을 법무 확인하는 것, (b) 공개 논문과 공개 알고리즘(Gustavson/McEwan simplex는 MIT, IQ 기법 설명, JCGT 해시 논문)에서 **직접 재작성**하는 것이다. 권장은 (b) [inf]. LYGIA는 "무엇을 만들지"의 카탈로그로만 참고한다.

---

## 2. pmndrs/postprocessing vs three.js EffectComposer

### 2.1 EffectPass가 이펙트를 합치는 방식
- EffectPass는 "automatically organizes and merges any given combination of effects": 여러 이펙트를 **한 프래그먼트 셰이더**로 합쳐 렌더 횟수를 줄인다. 이펙트마다 자기 blend function을 고른다(https://github.com/pmndrs/postprocessing).
- 이펙트 계약(https://github.com/pmndrs/postprocessing/wiki/Custom-Effects):
  - `void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor)` 또는 UV만 바꾸는 `void mainUv(inout vec2 uv)`. 깊이를 쓰는 변형은 `depth` 인자가 붙는다.
  - 이펙트는 자기 출력 버퍼가 없다. 전역 변수와 상수를 정의하면 안 된다(합쳐질 때 충돌하므로).
  - `EffectAttribute.CONVOLUTION`은 입력 버퍼에서 추가 샘플을 읽는 이펙트다. **한 EffectPass에 CONVOLUTION은 하나만** 허용된다. **CONVOLUTION과 `mainUv` 이펙트는 같이 못 쓴다**. 호환이 안 되면 경고한다. `DEPTH`는 컴포저에 깊이 텍스처를 요청한다.
  - 요점 [inf]: 픽셀 국소 연산(색 보정, 비네트, 그레인, 톤맵)은 합칠 수 있다. 이웃 픽셀을 읽는 연산(블러, 블룸, 샤픈, 색수차의 다중 샘플)은 "앞 단계 결과 전체"가 필요하므로 별도 패스로 나눈다. UV 왜곡(`mainUv`)은 앞 단계의 같은 UV를 공유한다는 전제가 있어서 convolution과 섞으면 어긋난다.
- 전체 화면 패스는 사각형 대신 **화면을 덮는 삼각형 하나**를 쓴다. 권장 렌더러 설정은 `antialias:false, stencil:false, depth:false, powerPreference:"high-performance"`. HDR 계열에는 `HalfFloatType` 프레임버퍼(`frameBufferType`)를 권한다. sRGB 8비트 버퍼는 밴딩과 클램프 문제가 있다(https://github.com/pmndrs/postprocessing, https://pmndrs.github.io/postprocessing/public/docs/).
- 2026년 현재 문서 사이트는 v7.0.0-beta.16 API를 노출한다(https://pmndrs.github.io/postprocessing/docs/interfaces/MipmapBlurPassOptions.html). v6이 안정판이다 [inf].

### 2.2 싼 블러/블룸
- **MipmapBlurPass**: MIP 체인을 따라 다운샘플한 뒤, 작은 레벨부터 업샘플하며 대응 다운샘플 레벨과 합친다("A + B = C, then D + C = F"). 첫 레벨이 **1/2 해상도**이고, 레벨마다 절반이 된다. 기본 levels 8, radius 0.85. 프레임버퍼가 8비트가 아니면 고정밀 정의를 켠다. 출처 주석은 Fabrice Piquet(froyok)의 UE4 블룸 글(https://raw.githubusercontent.com/pmndrs/postprocessing/main/src/passes/MipmapBlurPass.js, https://pmndrs.github.io/postprocessing/docs/interfaces/MipmapBlurPassOptions.html).
- 레벨 수는 성능에 큰 영향이 없다. 버퍼가 빠르게 작아지기 때문이다(https://pmndrs.github.io/postprocessing/manual/demos/light-shadow/bloom, 검색 요약). BloomEffect의 구식 `resolutionScale`(0.5)은 `mipmapBlur`로 대체되었다(https://pmndrs.github.io/postprocessing/docs/interfaces/BloomEffectOptions.html).
- **KawaseBlurPass**: 기본 `resolutionScale` 0.5, kernelSize MEDIUM(https://pmndrs.github.io/postprocessing/public/docs/class/src/passes/KawaseBlurPass.js~KawaseBlurPass.html).
- **Dual filtering**(ARM, Marius Bjørge, SIGGRAPH 2015): Kawase를 변형해 다운샘플 커널과 업샘플 커널을 따로 쓴다. 97×97 가우시안 상당을 맞출 때 Kawase는 1/16 해상도에서 9패스이고, dual은 down 4 + up 4로 8패스다. 결과는 동등하고 비용은 "much less"(https://community.arm.com/cfs-file/__key/communityserver-blogs-components-weblogfiles/00-00-00-20-66/siggraph2015_2D00_mmg_2D00_marius_2D00_notes.pdf).
- three.js **UnrealBloomPass**: 밝기 high-pass(threshold) → MIP 체인(약 5단) → 레벨별 분리형 가우시안(커널 반경이 레벨마다 커짐) → 가중 합. 톤매핑이 켜져 있어야 올바르게 보인다(https://threejs.org/docs/pages/UnrealBloomPass.html. 커널 수치는 소스 기준 요약이라 버전별로 확인 필요).

### 2.3 three.js EffectComposer와의 차이
- three.js `EffectComposer`: 패스를 추가 순서대로 실행하고, `readBuffer`/`writeBuffer` 두 버퍼를 핑퐁한다. 마지막 패스가 화면으로 간다. WebGLRenderer 전용이다(https://threejs.org/docs/pages/EffectComposer.html). **패스마다 전체 화면 렌더 1회**이므로 이펙트 N개면 N번의 전체 화면 읽기·쓰기가 생긴다 [inf].
- pmndrs는 이펙트 N개를 셰이더 1개로 합쳐 대역폭을 아낀다. 합칠 수 없는 경계(convolution, 깊이, mainUv 충돌)에서만 패스를 나눈다.
- **BlendFunction**: 이펙트 결과를 `inputColor`에 어떻게 섞을지 이펙트별로 정한다(Normal, Add, Screen, Multiply, Overlay, Softlight 등. enum 목록, https://pmndrs.github.io/postprocessing/public/docs/). Unicorn Studio도 이펙트 레이어마다 blend mode와 mask를 둔다(§3). 두 도구가 같은 모델로 수렴한다.

---

## 3. Unicorn Studio와 유사 노코드 도구 (마케팅 주장은 주장으로 표기)

### 3.1 Unicorn Studio 레이어 모델
- 씬은 "a published WebGL composition made of layers and effects". 레이어 종류는 text("Text as HTML" 옵션), image, shape, video, 3D model, mouse trail, 그리고 이펙트 레이어다(https://www.unicorn.studio/unicornstudio-llms.txt).
- **이펙트는 아래 레이어 전체를 처리하는 레이어로 쌓인다**. blend mode와 mask를 붙일 수 있다. 대부분은 아래를 왜곡·재채색·블러·발광시키고, Fog·Beam·Sparkle처럼 위에 콘텐츠를 더하는 것도 있다(https://www.unicorn.studio/docs/effects/).
- 이펙트 카탈로그는 93개와 Custom이고 11개 범주다(https://www.unicorn.studio/docs/effects/).
  - Generative & 3D: 2D SDF, 3D SDF, Aurora, Blocks, Gradient, Nebula, Noise Fill, Pattern, Wisps, Fog, Cloth Physics, Particle formation…
  - Distortion & Refraction: Chromatic aberration, FBM, Feedback, Flow field, Glitch, Lens distort, Liquify, Polar, Ripple, Swirl, Waves, Reflective surface…
  - Lighting & Glow: Bloom, Fast Bloom, God rays, Halation, Normal map, Point light, Water caustics, Window Light…
  - Stylize/Dither/Print: Dither, Glyph Dither, Halftone, Pixel sort, Pixelate, VHS, Oil Paint, Outline…
  - Blur & Focus: Blur, Bokeh, Fast blur, Progressive blur, Radial/Zoom/Motion blur…
  - Color & Grading: Adjust, Duotone, Gradient map, Posterize, Vignette, Hologram
  - Texture & Grain: Film Grain, Grain, Stipple
  - Interactive & Cursor: Light trail, Mouse ripple, Mouse trail, Particle emission, Path draw
  - Transitions & Reveals: Reveal(진행도를 load/scroll/hover에 바인딩)
  - Utility: Anti-alias, Mirror, Replicate, Transform
  - Custom GLSL. 문서 홈은 "multi-pass custom GLSL editor"를 언급한다(https://www.unicorn.studio/docs/).

### 3.2 인터랙션
(https://www.unicorn.studio/docs/events/)
- **Appear**: 뷰포트 진입 시 발동. Start/End 값, Duration 0–1000ms, Delay 0–2500ms, Easing, Loop, Loop Delay.
- **Scroll**: "Scroll Into View"는 From/To, Delay와 Duration을 **뷰포트 높이 %**(Duration 0–200%vh)로 정하고 Momentum과 Spring을 둔다. "While Scrolling"은 위치가 아니라 **스크롤 속도**에 반응한다(Ignore Direction).
- **Hover**: 캔버스 또는 요소 bbox 기준. Forwards Only 옵션이 있다. **Mousemove**는 커서 속도에 Sensitivity, Momentum, 리셋 Delay를 준다.
- 서로 다른 트리거의 이벤트는 같은 속성에 **가산**된다. 같은 속성의 스크롤 바 여러 개는 순차 재생된다. 브레이크포인트(Desktop/Tablet/Mobile)별로 이벤트를 켤 수 있다. 타임라인에서 1초는 반 뷰포트 스크롤로 환산된다.
- 우선순위: authored base → breakpoint → variable/runtime override → active event animation. 외부 스크롤(Lenis 등)은 `UnicornStudio.setScroll()`로 주입한다(https://www.unicorn.studio/unicornstudio-llms.txt).

### 3.3 임베드와 런타임 (직접 측정 포함)
- SDK `unicornStudio.umd.js` v2.6.3: **218,511 B 원본, 약 61 KB gzip**(jsDelivr `hiunicornstudio/unicornstudio.js@v2.6.3`에서 2026-12-10 직접 측정).
- 같은 파일을 grep한 결과: `getContext("webgl2")`가 실패하면 `"webgl"`로 폴백하고, `KHR_parallel_shader_compile` 옵션, `webglcontextlost/restored` 핸들러, `visibilitychange`, `OES_texture_half_float`/`EXT_color_buffer*`가 있다. 뷰포트 판정은 IntersectionObserver가 아니라 `getBoundingClientRect` 기반이다(직접 확인).
- 문서상 WebGL 2가 없으면 text 레이어만 HTML로 렌더되고 이펙트, 이미지, 셰이프, 블렌드는 렌더되지 않는다(https://www.unicorn.studio/unicornstudio-llms.txt).
- 성능 옵션(https://unicorn.studio/docs/performance):
  - 레이어별 **Downsample** 0.25/0.5/0.75/1. 0.5면 "75% fewer pixels"이고, 텍스트와 선명한 셰이프는 1을 유지한다.
  - **Scale** 0.25–1. 부드러운 앰비언트는 0.5–0.75면 충분하다.
  - **DPI** 1–2. "DPI 2 is 4x the work of DPI 1"이고 1–1.5를 권장한다. 임베드 기본값은 1.5다(https://unicorn.studio/docs/embed).
  - **FPS** 24/30/60/120. 앰비언트는 30이면 충분하고, 60 이상은 빠른 모션과 마우스용이다. SDK가 강제하므로 두 번째 리미터를 두지 말라고 한다.
  - **Flatten (Beta)**: 호환되는 레이어를 셰이더 하나로 합친다. 체인을 깨는 레이어는 스택 위로 보낸다. pmndrs EffectPass 병합과 같은 발상이다.
  - **Lazy load**: 폴드 아래만 켜고 히어로는 eager. **Production mode**: CDN에서 씬 데이터를 받는다. SDK는 `<head>`에 async/defer로 둔다.
  - 비싼 이펙트로 명시된 것: Aurora, 3D Shape, Bokeh, Noise blur, Nebula, Bloom, **FBM**, Godrays, Mouse trail/ripple, Light draw. 같은 이펙트를 여러 레이어에 거는 대신 씬 전체에 한 번 건다.
  - SDK v2.5.0+: 가장 아래의 "변하는 레이어"보다 아래 레이어는 **한 번 그려 텍스처로 캐시**한다. 애니메이션이 없으면 그리기를 멈추고 마지막 프레임을 유지한다. 루프가 없는 appear가 끝난 레이어도 텍스처로 고정한다.
  - 컨텍스트 예산: 브라우저 한도는 16(Android 8). v2.4.1+는 보이는 씬부터 컨텍스트를 주고 화면 밖 씬은 반납한다(마지막 프레임 유지). v2.4.3+는 데스크톱에서 2개를 남겨 둔다.
  - 에디터에서 F 키를 누르면 0–100 비용 점수가 나오고, 테스트 페이지는 Excellent/Good/Strained/Poor로 표시한다.
- **폴백**: 정적 이미지 폴백은 문서에 없다. reduced-motion SDK 설정도 없어서 호스트 코드가 변수를 낮춰야 한다(https://www.unicorn.studio/unicornstudio-llms.txt). "90+ effects", "agent" 같은 문구는 마케팅이다.

### 3.4 Paper Shaders (paper.design)
- 라이선스는 **Apache-2.0**이다(LICENSE 직접 확인, https://raw.githubusercontent.com/paper-design/shaders/main/LICENSE). 0.0.77에서 전환했다. 일부 Mintlify 문서에 PolyForm Shield 문구가 남아 있어 불일치가 있다(검색 요약). 저장소의 LICENSE가 기준이다.
- 카탈로그(https://shaders.paper.design/):
  - Effects: Mesh/Static mesh/Static radial/Grain gradient, Dithering, Dot orbit, Dot grid, Warp, Spiral, Swirl, Waves, Neuro/Perlin/Simplex noise, Voronoi, Pulsing border, Metaballs, Color panels, Smoke ring, God rays
  - Image Filters: Paper texture, Fluted glass, Water, Image dithering, Halftone dots/CMYK, Lens distortion
  - Logo Animations: Heatmap, Liquid metal, Gem smoke
- `shader-mount.ts`의 안정성 기제(https://raw.githubusercontent.com/paper-design/shaders/main/packages/shaders/src/shader-mount.ts):
  - `maxPixelCount` 기본 1920·1080·4. 넘으면 렌더 크기를 축소한다.
  - `minPixelRatio` 기본 2. 1x 화면에서도 2x로 렌더해 AA를 얻는 대신 GPU 비용이 든다.
  - `devicePixelContentBoxSize`를 우선 쓰고 `visualViewport.scale`(핀치 줌)을 반영한다.
  - IntersectionObserver와 `visibilitychange`로 보이지 않으면 속도를 0으로 둔다. **speed=0이면 rAF를 완전히 멈추고 uniform 변경 시에만 1회 렌더**한다.
  - `webgl2`를 `antialias/depth/stencil:false`로 요청하고, 실패하면 throw한다. **context loss 핸들러는 없다**. dispose 때 `WEBGL_lose_context`를 호출한다.
  - `MEDIUM_FLOAT` 정밀도가 23비트 미만이면 `lowp/mediump` 선언을 `highp`로 정규식 치환한다.
- (이전 노트 §2와 겹치므로 세부는 `shader_libraries.md` 참고.)

### 3.5 shaders.com
- 데스크톱 앱과 MIT 라이선스 **WebGPU** 엔진·컴포넌트 라이브러리(`shaders` npm)다. 에이전트가 무한 캔버스에서 변형을 만들고 React/Vue/Svelte/Solid/JS 코드로 내보낸다. "1,000+ pro shaders"는 주장이다. 페이지에 WebGL 폴백 언급은 없다(https://shaders.com/). 세부는 `shader_libraries.md` §1, §7.

---

## 4. 고전 기법: 비용과 품질

### 4.1 Inigo Quilez
- **fBM**(https://iquilezles.org/articles/fbm/): 이득 G = 2^-H이고, 그래픽에서 가장 흔한 값은 G=0.5(H=1)이다. 옥타브마다 주파수 ×2, 진폭 ×G. `pow` 형태보다 반복 곱이 싸다. lacunarity를 2.01/1.99처럼 **디튠**하고 2D에서는 옥타브마다 **도메인을 회전**해 격자 정렬 패턴을 깬다. 점진 합산이라 LOD와 AA를 위한 band-limit가 쉽다.
- **Domain warping**(https://iquilezles.org/articles/warp/): f(p + h(p)). 2D 코드 기준 fbm 호출 수는 **워프 없음 1, 1단 워프 3(q에 2 + 최종 1), 2단 워프 5(q 2 + r 2 + 최종 1)**. 중간값 q, r을 색 매핑(길이, 성분)에 재사용하면 추가 비용 없이 색 다양성을 얻는다.
- **노이즈 미분**(https://iquilezles.org/articles/morenoise/): 해석적 미분은 central difference보다 약 5배 싸다. 법선과 조명이 필요하면 `noised` 계열을 쓴다.
- **smooth minimum**(https://iquilezles.org/articles/smin/): k를 블렌드 두께(거리 단위)로 정규화한다(quadratic `k*=4`, cubic `k*=6`). 기본 추천은 quadratic("fast, close enough to circular, never overestimates")이다. **순서 무관(결합 법칙)**은 exponential과 circular geometric뿐이다. quadratic/cubic은 `.y`로 색 블렌드 계수를 돌려준다.
- **2D SDF 목록**(https://iquilezles.org/articles/distfunctions2d/): circle, box, rounded box, segment, triangle, star, polygon, bezier, arc 등의 정확한 거리 함수 모음이다. 셰이프/마스크 프리미티브의 기준 레퍼런스로 쓴다.
- **코사인 팔레트**(https://iquilezles.org/articles/palettes/): `a + b*cos(6.283185*(c*t+d))`. 파라미터는 vec3 4개(밝기, 대비, 진동수, 위상). GPU의 cos는 근사보다 빠르다. 에이전트가 다루기 좋은 "12개 숫자 팔레트"다 [inf].
- **Raymarching**(https://iquilezles.org/articles/raymarchingdf/): 정량 스텝 수는 없다. 경사가 클수록 스텝을 줄인다(Lipschitz). 대칭으로 SDF 평가를 줄인다(18개를 4개로).
- 커뮤니티 관행 [inf]: 2D 배경 raymarch는 64–100스텝, 3D 히어로 오브젝트는 80–128스텝에 거리 ε≈1e-3·t, 최대 거리 컷으로 조기 종료한다. 근거 출처를 찾지 못했으므로 `shader_cost_probe.md` 방식으로 실측해 확정한다.

### 4.2 The Book of Shaders
- 장 구성(https://thebookofshaders.com/): 7 Shapes, 8 Matrices, 9 Patterns, 10 Random, 11 Noise, 12 Cellular, 13 fBM.
- fBM 장(https://thebookofshaders.com/13/): turbulence(부호 노이즈의 abs → 날카로운 골), ridge(골을 뒤집어 능선), multifractal, 도메인 워핑. 노이즈 그라디언트로 좌표를 밀면 유용하다. 픽셀보다 작은 디테일은 의미가 없으므로 무한 합은 불필요하다.

### 4.3 픽셀당 비용 감각 [inf, 산술]
- 1920×1080×DPR1 ≈ 2.07M px. DPR 1.5면 4.67M, DPR 2면 8.3M px.
- 5옥타브 fbm은 픽셀당 noise 5회다. 2단 도메인 워프는 fbm 5회 × 5옥타브 = **noise 25회/px**이고, 1080p@1x에서 프레임당 약 5200만 noise 평가다. 3D simplex 한 번이 대략 수십 ALU 명령이므로, 통합 GPU나 모바일에서는 **풀해상도 2단 워프가 예산을 쉽게 넘는다**. Unicorn이 FBM을 "expensive"로 분류한 것과 맞는다(§3.3).
- 해상도 레버가 가장 크다. DPR 2→1은 4배, Unicorn의 Downsample 0.5는 픽셀 75% 감소(§3.3). 부드러운 노이즈 필드는 저주파라서 **1/2–1/4 해상도로 렌더하고 bilinear 업스케일**해도 거의 티가 안 난다.

### 4.4 노이즈 텍스처 vs 절차적 해시
- GPU Gems 2(https://developer.nvidia.com/gpugems/GPUGems2/gpugems2_chapter26.html): 미리 계산한 3D 노이즈 텍스처가 전통적 방법이다. 셰이더 내 계산은 메모리를 덜 쓰고, 보간이 셰이더에서 일어나 품질이 낫다. 텍스처 방식은 이음매와 타일링 문제가 있다.
- McEwan 외 2012(https://arxiv.org/pdf/1204.1461): 텍스처 대역폭이 병목이 되는 경우가 많아 텍스처 없는 계산형 노이즈가 매력적이다. 성능은 기존 GPU 구현과 대등하다.
- NVIDIA GDC2003: fbm은 보통 4옥타브 이상이고 옥타브마다 노이즈를 1회 평가한다. 그래서 옥타브가 많을수록 텍스처가 유리하다(https://www.nvidia.com/docs/IO/8230/GDC2003_OGL_ProceduralNoise.pdf).
- 해시 품질과 속도: Jarzynski & Olano, JCGT 2020. TestU01 품질과 GPU 속도의 파레토 분석에서 **PCG**(정수)가 균형이 가장 좋다(https://www.jcgt.org/published/0009/03/02/paper.pdf, 요약 https://www.reedbeta.com/blog/hash-functions-for-gpu-rendering). WebGL2(ESSL 3.00)는 `uint` 비트 연산을 지원하므로 `fract(sin(x)*43758.5)` 해시 대신 정수 해시를 쓸 수 있다 [inf]. sin 해시는 GPU와 정밀도에 따라 패턴이 깨진다. Dave Hoskins "Hash without Sine"(https://www.shadertoy.com/view/4djSRW)이 대안 계열이다.
- 절충안 [inf]: 배경 필드는 **(a) 64–256² RGBA8 타일링 value-noise 텍스처를 `REPEAT`+`LINEAR`로 쓰는 저비용 경로**와 **(b) 정수 해시 기반 절차 노이즈의 고품질 경로**를 둘 다 두고, 품질 티어에 따라 바꾼다. 텍스처 경로는 옥타브당 텍스처 fetch 1회라 다옥타브 fbm에서 특히 싸다. 블루노이즈 디더 텍스처(§5.8)와 업로드 비용을 공유한다.

---

## 5. WebGL2 성능과 안정성

### 5.1 동기 정지 금지 (MDN)
(https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
- `getError()`("flush + round-trip"), `get*Parameter()`, `checkFramebufferStatus()`, CPU로의 `readPixels()`, `getBufferSubData()`는 프로덕션 루프에서 쓰지 않는다. 정상 페이지가 내는 오류는 `OUT_OF_MEMORY`와 `CONTEXT_LOST_WEBGL`뿐이어야 한다.
- 읽어야 한다면 PIXEL_PACK_BUFFER + `fenceSync` + `clientWaitSync` 폴링으로 비동기 readback을 한다.

### 5.2 셰이더 컴파일
- 모든 셰이더를 compile한 뒤 모두 link하고, 상태 확인은 마지막에 몰아서 한다. COMPILE_STATUS는 **link가 실패했을 때만** 조회한다. 조회 자체가 파이프라인을 끊는다(MDN 위 문서).
- `KHR_parallel_shader_compile`: `COMPLETION_STATUS_KHR`를 다음 프레임부터 폴링하고, 완료되면 사용한다. 지원은 Chrome 76+, Edge 79+, Safari 14.1+/iOS 14.5+이고 **Firefox는 미지원**이다(https://caniuse.com/wf-khr-parallel-shader-compile). Safari 16 Apple Silicon에서 여전히 블로킹된다는 보고가 있다(https://bugs.webkit.org/show_bug.cgi?id=251514). Unicorn SDK도 옵션으로 이 확장을 쓴다(§3.3).

### 5.3 정밀도
- MDN: fragment에 무조건 `highp`를 쓰면 일부 구형 모바일에서 동작하지 않는다. `GL_FRAGMENT_PRECISION_HIGH` 분기를 권한다. 반대로 `mediump`는 모바일에서 깨진 렌더를 자주 낸다. iOS float 텍스처는 `highp sampler2D`가 아니면 lowp 샘플이 된다. stage 간 int는 `highp`로 둔다(https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).
- Chrome: 가능하면 mediump를 쓰라. 모바일에서 빠르고 데스크톱은 어차피 무시한다(https://developer.chrome.com/blog/use-mediump-precision-in-webgl-when-possible).
- **시간 uniform**: mediump(fp16, 가수 10비트)에서 큰 `uTime`은 정밀도를 잃어 계단·떨림이 생긴다. highp가 일부 하드웨어에서도 mediump와 같을 수 있다(https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/at-home-on-the-range---why-floating-point-formats-matter-in-graphics). Safari는 Metal 변환 시 fast-math를 쓴다는 WebKit 개발자 언급이 있다(https://www2.webkit.org/show_bug.cgi?id=237434).
- 실무 [inf]: 시간은 CPU에서 `mod(t, 주기)`로 감아 작은 값으로 넘긴다. 노이즈 좌표 계산은 highp로 고정한다. 색 연산만 mediump로 둔다.

### 5.4 프레임버퍼, 텍스처, 알파
- `invalidateFramebuffer`로 다 쓴 depth/stencil/MSAA 첨부를 버린다. FBO 첨부는 미리 구성하고 바꾸지 않는다. `texStorage`로 미리 할당한다. RGB8은 에뮬레이션이라 느리니 RGBA8을 쓴다. float 렌더 가능 여부와 float blend(`EXT_float_blend`)는 따로 확인한다(MDN 위 문서).
- `alpha:false`는 일부 플랫폼에서 비싸다. 셰이더가 알파 1.0을 출력하게 하는 편이 낫다(MDN).
- 전체 화면은 삼각형 1개, `antialias/depth/stencil:false`(§2.1, §3.4). attribute 0을 활성 배열로 유지한다(macOS 에뮬레이션 회피, MDN).

### 5.5 컨텍스트 수와 손실
- 활성 컨텍스트 한도는 Chrome 데스크톱 16, Android 8, 전용 워커당 4. 초과하면 **가장 오래된 컨텍스트가 강제로 손실**된다. WebKit도 16이고 "the oldest context will be lost" 경고를 낸다. Firefox는 principal당 300이다(https://bugzilla.mozilla.org/show_bug.cgi?id=1748592, https://webkit.googlesource.com/WebKit/+/70e10861eb2fbd9d0862fd8702874c25ae5d8bfd%5E%21, https://bugzilla.mozilla.org/show_bug.cgi?id=1628193). Unicorn은 16/8을 전제로 예산을 공유한다(§3.3).
- 손실 처리(MDN, Khronos 위키 https://wikis.khronos.org/webgl/HandlingContextLost, 이번에는 403으로 원문 미확인):
  - `webglcontextlost`에서 `event.preventDefault()`를 해야 복원이 가능하다. 이때 rAF를 취소한다.
  - `webglcontextrestored`에서 프로그램, 버퍼, 텍스처, FBO를 전부 재생성한다.
  - `webglcontextcreationerror`도 처리한다.
  - 테스트는 `WEBGL_lose_context.loseContext()/restoreContext()`로 한다. 다 쓴 컨텍스트는 `loseContext()`로 즉시 반납하되, 이를 위해 unload 핸들러를 달지는 않는다(MDN).
  - Paper Shaders는 손실 처리가 없고 Unicorn은 있다(§3.3, §3.4). Pottery는 있어야 한다.

### 5.6 해상도: DPR 캡과 동적 스케일링
- 정확한 디바이스 픽셀 크기는 `ResizeObserver({box:'device-pixel-content-box'})`로 받는다. 크기 변경은 **다음 프레임 시작에서** 적용한다(캔버스 크기를 바꾸면 내용이 지워지고, RO 콜백은 rAF 뒤에 실행된다). DPR만 바뀌는 경우는 `matchMedia`로 감지한다(MDN).
- 백버퍼는 낮추고 CSS 크기는 유지해 품질과 속도를 교환한다(MDN). Paper는 총 픽셀 상한 1920·1080·4(§3.4), Unicorn은 DPI 1–1.5에 기본 1.5(§3.3)다.
- 적응형 품질(drei `PerformanceMonitor`, https://drei.docs.pmnd.rs/performances/performance-monitor):
  - 250ms 평균 FPS 샘플 10회 중 **75%**가 경계 `[50,60]`(고주사율이면 `[50,90]`)을 벗어나면 incline/decline 콜백이 온다.
  - factor 0–1(시작 0.5, step 0.1)로 DPR을 `0.5 + 1.5·factor` 범위에서 조정한다. flipflops 상한을 넘으면 `onFallback`으로 고정한다.
- R3F: on-demand 렌더(`frameloop="demand"`), 상호작용 중 `regress()`로 일시 품질 하향(https://r3f.docs.pmnd.rs/advanced/scaling-performance).

### 5.7 OffscreenCanvas와 워커
- MDN Baseline Widely available(2023-03부터). `transferControlToOffscreen()` 후 워커에서 `getContext("webgl"/"webgl2")`와 워커 rAF를 쓴다(https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas).
- Safari는 16.4에서 2D만 됐고, **17부터 WebGL이 되지만 OS에 의존한다**(macOS Sonoma/iOS 17 이상, Ventura의 Safari 17.1은 불가). 그래서 **기능 감지를 워커 안에서** 해야 한다(https://bugs.webkit.org/show_bug.cgi?id=183720 계열 스레드, https://www2.webkit.org/show_bug.cgi?id=254071). 17.4.1에서 전송된 OffscreenCanvas 렌더 실패 보고가 있다(https://bugs.webkit.org/show_bug.cgi?id=274301).
- 함의 [inf]: 워커 렌더는 메인 스레드 jank(React 하이드레이션 등)에서 셰이더를 해방한다. 대신 스크롤과 포인터 값을 postMessage로 넘기므로 **1프레임 지연**이 생기고, 컨텍스트 한도(워커당 4)와 폴백 경로 두 벌이 필요하다. 배경 앰비언트(스크롤 비연동)에만 선택적으로 쓰고, 스크롤 결합 씬은 메인 스레드에 둔다.

### 5.8 전력과 가시성
- 백그라운드 탭에서는 rAF가 멈춘다(https://developer.chrome.com/blog/background_tabs). iOS 저전력 모드에서는 rAF와 CSS 애니메이션이 30fps로 스로틀된다(https://motion.dev/magazine/when-browsers-throttle-requestanimationframe, https://bugs.webkit.org/show_bug.cgi?id=168837 계열). Chrome Energy Saver는 화면 주사율을 낮추므로 **rAF 간격을 16.67ms로 가정하면 안 되고**, 시간은 반드시 timestamp 차이로 진행한다(https://developer.chrome.com/blog/memory-and-energy-saver-mode).
- 화면 밖이면 정지한다. Paper는 IO와 visibilitychange로 speed 0, Unicorn은 오프스크린 렌더 중단과 정지 씬 프레임 유지다(§3.3, §3.4).
- 사용자 신호:
  - `prefers-reduced-motion`
  - `prefers-reduced-transparency`: Chromium 118/119+만 지원하고 Firefox와 Safari는 미지원이다(https://caniuse.com/wf-prefers-reduced-transparency, https://developer.chrome.com/blog/css-prefers-reduced-transparency). 점진적 향상으로만 쓴다.
  - `navigator.connection.saveData`, Battery API: Chromium 전용 [inf, 일반 지식].

### 5.9 밴딩과 디더
- 8비트 출력에서 부드러운 그라데이션은 밴딩이 생긴다. 노트북 패널 다수는 6비트+FRC다(https://blog.frost.kiwi/GLSL-noise-and-radial-gradient/).
- **Interleaved Gradient Noise**(Jimenez, CoD:AW 2014): 텍스처 없이 ALU 몇 개로 끝나고 패턴이 보기 좋다. 다만 패턴이 보이고 앨리어싱이 생길 수 있다. 메모리 조회 여유가 없을 때 추천된다(https://bartwronski.com/2016/10/30/dithering-part-three-real-world-2d-quantization-dithering/).
- 시간 누적 품질은 white < IGN < **blue noise** 순이다(https://blog.demofox.org/2017/10/31/animating-noise-for-integration-over-time/). 블루노이즈는 작은 텍스처(예: 64²)가 필요하다 [inf].
- 실무 [inf]: 최종 출력 직전(톤맵 뒤, 8비트 양자화 전)에 ±0.5/255 범위의 디더를 더한다. 가능하면 삼각 분포로 리맵한다(Wronski 글이 triangular remap을 비교). 중간 버퍼는 HalfFloat로 둔다(§2.1). 블러와 블룸 체인은 8비트에서 밴딩이 심하므로 half float를 우선한다.

---

## 6. 스크롤 연동 렌더링

- **JS 스크롤 → uniform**:
  - 스크롤 이벤트는 비동기이고 메인 스레드 애니메이션은 jank에 취약하다(https://developer.chrome.com/blog/scroll-animation-performance-case-study). `scrollTop`을 읽어 구동하면 "easy D-Tier"이고 스크롤보다 1프레임 늦을 수 있다(https://motion.dev/blog/web-animation-performance-tier-list-2025). Firefox도 APZ 비동기 스크롤 때문에 스크롤 연동 효과가 늦을 수 있다고 경고한다(https://firefox-source-docs.mozilla.org/performance/scroll-linked_effects.html).
  - 실무 [inf]: 스크롤 이벤트에서는 값만 기록하고, rAF 한 곳에서 **한 번만** `scrollY`를 읽는다. 섹션 위치(`getBoundingClientRect`)는 resize나 IO 진입 때만 캐시하고 매 프레임 레이아웃을 읽지 않는다. 읽기를 전부 마친 뒤에 쓴다. Unicorn은 Lenis 같은 가상 스크롤을 `setScroll()`로 주입받는다(§3.2). 같은 패턴을 쓴다.
- **CSS 스크롤 구동 애니메이션**:
  - compositor 속성(transform, opacity, filter)에 걸면 하드웨어 가속된다(https://motion.dev/blog/web-animation-performance-tier-list-2025, https://developer.chrome.com/blog/hardware-accelerated-animations).
  - Safari는 **26.0부터 scroll-driven animations(`view()` 포함)를 지원**한다(https://webkit.org/blog/17333/webkit-features-in-safari-26-0/). Chrome은 115부터다 [inf, 일반 지식].
- **`@property` + view-timeline을 JS로 읽기**:
  - CSS 변수 애니메이션은 영향받는 요소의 paint를 항상 유발한다. 전역 변수는 트리 전체 스타일을 무효화한다(1,300개 요소에서 약 8ms/프레임 사례). 완화책은 가까운 범위에 두거나 `@property {inherits:false}`로 등록하는 것이다(motion.dev 위 글).
  - `getComputedStyle` 읽기는 스타일 재계산을 강제한다. web.dev 벤치마크가 바로 이 방식으로 재계산 비용을 잰다(https://web.dev/blog/at-property-performance).
  - 결론 [inf]: "CSS 타임라인이 계산한 진행도를 JS가 매 프레임 읽어 uniform에 넣는" 방식은 **메인 스레드 스타일 재계산을 매 프레임 일으키고 compositor 이점이 사라진다**. 셰이더 uniform은 JS 스크롤 값으로 직접 구동한다. CSS 타임라인은 DOM 레이어(텍스트 리빌, transform, opacity)에만 쓴다.
- **clip-path 애니메이션**:
  - Chrome의 compositor 대상 목록에는 opacity/filter/transform만 있고 clip-path와 background-color는 "soon"이었다(https://developer.chrome.com/blog/hardware-accelerated-animations).
  - Chromium의 `CompositeClipPathAnimation` 작업은 진행 중이다. 2026-01-28 WebKit 버그에 "close to launching"이라는 언급이 있다(https://bugs.webkit.org/show_bug.cgi?id=185816). shape() 통합은 플래그 뒤에 있다(https://chromium.googlesource.com/chromium/src/+/ead0ee8d0c6666ff22657f3ac744ea4413e1774b). **안정판 출시 마일스톤은 확인하지 못했다**.
  - Firefox는 93에서 compositor clip-path를 넣고, 불가능하면 메인 스레드로 폴백한다(https://bugzilla.mozilla.org/show_bug.cgi?id=1718701). WebKit 버그는 2018년부터 열려 있다.
  - 실무 [inf]: 큰 clip-path 리빌은 브라우저마다 메인 스레드 paint일 수 있다. 전체 화면급 마스크 리빌은 **셰이더 안의 SDF 마스크**(uniform 진행도)로 하거나, transform 가능한 사각형 `inset()` 근사로 대체한다.
- **will-change**: 레이어 승격은 결국 브라우저가 정한다. 과다하거나 거대한 레이어는 GPU 메모리를 터뜨린다. MDN은 "sparingly"를 권한다(motion.dev 위 글). `filter: blur()`는 가속되지만 반경과 면적에 비례해 비싸서 Framer는 10px 초과에 경고한다(같은 글).
- **WebGL 자체의 위치**: 셰이더는 rAF로 스케줄되므로 메인 스레드가 막히면 프레임을 놓친다. S-Tier가 아니다(같은 글). 고정 배경 씬(sticky/pinned)은 캔버스를 `position: sticky` 또는 `fixed` 컨테이너 하나에 두고 스크롤 진행도만 uniform으로 넘긴다. 섹션마다 캔버스를 만들지 않는다 [inf]. 컨텍스트 한도(§5.5) 때문이다.

---

## 7. 셰이더 "종류" 분류: 도구들이 수렴하는 지점과 제안

### 7.1 관찰
- Unicorn의 11개 범주(§3.1), Paper의 Effects/Image Filters/Logo Animations(§3.4), LYGIA 폴더(§1.1), pmndrs의 Effect(색·톤·그레인·비네트·블룸·DOF·글리치·색수차…)는 모두 **"생성자(빈 화면에 그림)"와 "필터(아래를 가공)"를 가르는 축**과 **"픽셀 국소" vs "이웃 샘플(convolution)" 축**으로 나뉜다. 두 번째 축은 합성 가능성(한 패스 병합)을 결정한다(§2.1).

### 7.2 Pottery 제안 분류 (합성 속성 포함)

| 족 | 하위 | 예시(도구) | 입력 | 병합 가능? | 상대 비용 |
|---|---|---|---|---|---|
| **G 생성자** | 그라데이션 | Mesh/Radial/Grain gradient(Paper), Gradient(Unicorn), 코사인 팔레트(IQ) | 없음 | 예(베이스) | 낮음 |
| | 노이즈 필드 | Perlin/Simplex/Neuro noise, Voronoi(Paper), Noise Fill, FBM, Nebula, Aurora(Unicorn), fbm/curl/worley(LYGIA) | 없음 | 예 | 중~높음(옥타브·워프 수) |
| | 패턴 | Dot grid, Dot orbit, Spiral, Waves(Paper), Pattern, Blocks, Guilloche(Unicorn) | 없음 | 예 | 낮음 |
| | 빛 | God rays, Beam, Point light, Caustics, Light(Unicorn/Paper) | 없음/깊이 | 대부분 예. 반경 샘플 god rays는 아니오 | 중~높음 |
| **E 이펙트** | 색/톤 | Adjust, Duotone, Gradient map, Posterize, Vignette(Unicorn), 톤맵 | 아래 색 | **예** | 낮음 |
| | 스타일라이즈 | Dither, Halftone, Pixelate, Grain, VHS, Stipple | 아래 색(+UV) | 예(Pixelate는 UV) | 낮음 |
| | 왜곡/워프 | Swirl, Ripple, Liquify, Lens, Polar, Flow field, Warp | 아래 **UV** | 예(`mainUv`형). convolution과 공존 불가 | 낮음~중 |
| | 블러/글로우 | Blur, Bokeh, Progressive/Radial/Zoom blur, Bloom, Halation | 아래 **이웃** | **아니오(별도 패스)** | 중~높음. mipmap/dual로 절감 |
| | 전환/리빌 | Reveal(Unicorn), 마스크 wipe | 진행도 + SDF | 예 | 낮음 |
| **S 셰이프/마스크** | SDF 프리미티브 | 2D SDF(Unicorn), distfunctions2d(IQ), Metaballs(Paper), smin 결합 | 없음 | 예 | 낮음(프리미티브 수에 비례) |
| | 텍스트/SVG 마스크 | Text 레이어, Logo Animations(Paper) | 마스크 텍스처(SDF/MSDF) | 예(fetch 1회) | 낮음 + 업로드 1회 |
| **M 재질(셰이프 위)** | 유리/굴절 | Fluted glass, Water(Paper), Reflective surface, Lens(Unicorn) | 아래 색 + 법선 | 굴절 오프셋 샘플은 이웃 읽기 → 별도 패스 | 중 |
| | 금속/네온/홀로 | Liquid metal, Gem smoke(Paper), Hologram, Neon 글로우 | SDF + 팔레트 | 본체는 예. 글로우는 블룸 패스 | 중 |
| **I 인터랙티브** | 포인터 | Mouse ripple, Mouse trail, Light trail, Particle emission | 포인터 uniform | 즉시형은 예 | 중 |
| | 피드백 | Feedback, trail(Unicorn) | **이전 프레임 텍스처** | 아니오(핑퐁 FBO) | 중. 메모리 2배 |
| **X 시뮬레이션** | 유체·천·입자 | Cloth Physics, Particle formation, Flow field(Unicorn), curl advection | 상태 텍스처 | 아니오(다중 패스) | 높음. 옵트인 |

- 분류 규칙 [inf]: 각 프리셋에 `family`(G/E/S/M/I/X), `reads`(`none|color|uv|neighbors|history|depth`), `cost`(1–5)를 메타데이터로 단다. 컴파일러는 `reads`로 패스 경계를 자동으로 정한다. `neighbors`/`history`가 나오면 패스를 끊는다. 이것은 pmndrs의 CONVOLUTION/DEPTH 속성(§2.1)과 Unicorn Flatten의 "체인을 깨는 레이어"(§3.3)를 일반화한 것이다.

---

## Pottery 엔진에 주는 시사점 (구체 규칙과 수치)

수치는 출처 값을 기준으로 하고, 출처가 없는 기본값은 **[inf]**이며 `shader_cost_probe.md` 방식으로 실측해 확정한다.

### A. 아키텍처
1. **페이지당 WebGL 컨텍스트 1개(최대 2개)**. 배경, 섹션 씬, 마스크를 한 컨텍스트에서 scissor/viewport로 나누거나, 고정 캔버스 하나가 스크롤 진행도로 씬을 전환한다. 한도는 데스크톱 16, Android 8이고, 초과하면 가장 오래된 것이 손실된다(§5.5). [inf]
2. **패스 병합 컴파일러**: 이펙트 체인을 `reads` 메타로 분할한다. `none|color|uv`는 한 셰이더에 인라인한다(mainImage/mainUv 계약을 차용, uniform과 함수명에 이펙트 ID 접두사). `neighbors|history`는 패스를 분리한다. 한 패스에 convolution은 1개까지이고 `uv` 왜곡과 혼합하지 않는다(pmndrs 규칙, §2.1).
3. **정적 레이어 캐시**: 가장 아래의 "변하는 레이어"보다 아래는 1회 렌더 후 텍스처로 고정한다. 아무것도 변하지 않으면 rAF를 중지한다(Unicorn v2.5, Paper speed=0, §3.3/§3.4).
4. 블러와 블룸은 **dual-filter/mipmap 체인만** 제공한다. 첫 레벨 1/2 해상도, 레벨 최대 6 [inf], HalfFloat 버퍼(지원 안 되면 RGBA8 + 디더). 분리형 큰 가우시안은 금지한다(§2.2).
5. LYGIA는 **벤더링 금지**(Prosperity 30일 시험, Patron은 후원 유지 조건, §1.3). 노이즈, SDF, 팔레트, smin은 공개 알고리즘으로 직접 작성한다. 해시는 PCG 계열 정수 해시를 쓴다(§4.4).

### B. 예산 (기본값 [inf], 실측으로 보정)
6. **픽셀 예산**: 총 렌더 픽셀 ≤ 1920×1080×2 ≈ 4.1M을 기본 상한으로 한다. Paper의 상한(1920·1080·4)보다 보수적으로 잡는다. 모바일은 ≤ 1.5M.
7. **DPR 캡**: 생성자 배경은 min(devicePixelRatio, 1.5)이고 저주파 노이즈 레이어는 내부 스케일 0.5까지 허용한다(Unicorn 권장 1–1.5, Downsample 0.5 = 75% 절감, §3.3). 텍스트와 SDF 경계 레이어는 DPR 최대 2.
8. **FPS**: 앰비언트는 30fps 상한이 기본이다(Unicorn, §3.3). 포인터와 스크롤 결합 씬은 디스플레이 주사율을 따르되 60 상한을 기본으로 한다. 시간 진행은 항상 timestamp 차이로 계산한다(Energy Saver와 iOS 저전력 30fps, §5.8).
9. **셰이더 비용 상한**(픽셀당, 기본 티어):
   - fbm 옥타브 ≤ 5(모바일 ≤ 3)
   - 도메인 워프 ≤ 1단(= fbm 3회). 2단(fbm 5회)은 high 티어이면서 1/2 해상도일 때만 허용.
   - raymarch ≤ 64스텝(high 128), 조기 종료 필수
   - 텍스처 fetch ≤ 8
   - 블러는 dual-filter 4+4 패스까지. (§4.1, §4.3)
10. **동적 해상도**: 250ms 창 FPS 평균을 10회 수집하고 75%가 하한(목표의 83%. 60fps면 50)을 밑돌면 내부 스케일을 0.1 단계로 낮추고(최저 0.5), 상한을 넘으면 올린다. 3회 왕복하면 고정한다(drei PerformanceMonitor 기본값 차용, §5.6).

### C. 안정성
11. 컨텍스트 생성: `webgl2`, `{antialias:false, depth:false, stencil:false, alpha:true, premultipliedAlpha:true, powerPreference:'high-performance'}`. 알파를 쓰지 않으면 셰이더에서 1.0을 출력한다(§5.4). WebGL2가 없으면 **정적 포스터 이미지와 CSS 그라데이션 폴백**으로 간다. Unicorn처럼 렌더가 사라지면 안 된다(§3.3).
12. **context loss 필수 처리**: lost에서 `preventDefault` 후 rAF를 중지하고 포스터를 노출한다. restored에서 모든 GL 리소스를 재생성한다. QA에서 `WEBGL_lose_context`로 강제 테스트한다(§5.5).
13. 컴파일: 모든 compile → 모든 link → (가능하면) `KHR_parallel_shader_compile` 폴링으로 비동기 준비. 준비 전에는 포스터나 CSS 폴백을 보여 준다. 오류 조회는 link 실패 시에만 한다. 프로덕션 루프에서 `getError/readPixels/getParameter`를 금지하고, 개발 모드에서만 래퍼로 검사한다(§5.1–5.2).
14. 정밀도: fragment 기본은 `highp`(`GL_FRAGMENT_PRECISION_HIGH` 가드). `uTime`은 CPU에서 주기로 감아 [0, 1000) 범위로 유지한다. 색 전용 연산만 mediump(§5.3).
15. 크기: `ResizeObserver(device-pixel-content-box)`를 쓰고, 크기 반영은 다음 rAF 시작 시점에 한다. DPR 변화는 `matchMedia`로 감시한다(§5.6).
16. **디더 상시 적용**: 최종 출력에 IGN(기본) 또는 64² 블루노이즈(high)를 ±0.5/255(삼각 분포)로 더한다. 그라데이션 계열 프리셋은 디더를 끌 수 없게 한다(§5.9).

### D. 가시성, 전력, 접근성
17. IntersectionObserver로 화면 밖이면 정지(마지막 프레임 유지)한다. `visibilitychange` 숨김이면 정지한다. 폴드 아래 씬은 진입 200px 전에 lazy 초기화한다 [inf] (Unicorn lazyLoad, §3.3).
18. `prefers-reduced-motion: reduce`이면 시간 진행 0(정지 프레임 1장), 스크롤 결합은 진행도 스냅 또는 크로스페이드로 대체한다. `prefers-reduced-transparency`(Chromium만)이면 유리와 블러 재질을 불투명 대체로 바꾼다. `saveData`이면 정적 포스터로 간다(§5.8).

### E. 스크롤 결합
19. 스크롤 값은 rAF 한 곳에서 1회 읽는다. 섹션 오프셋은 resize나 IO에서만 재측정한다. 외부 스무스 스크롤은 주입 API(`setScroll` 유사)로 받는다(§6).
20. **셰이더 uniform을 CSS `@property` + view-timeline에서 `getComputedStyle`로 읽지 않는다**(매 프레임 스타일 재계산, §6). CSS 스크롤 타임라인은 DOM의 transform/opacity/filter 전용이다.
21. 큰 화면 리빌은 `clip-path` 애니메이션 대신 셰이더 SDF 마스크로 한다(Chrome 컴포지터 clip-path 출시 미확인, WebKit 미지원, §6). `will-change`는 활성 애니메이션 동안에만 단다.

### F. 에이전트/프리셋 계약
22. 모든 프리셋에 `family`, `reads`, `cost(1–5)`, `minTier`, `posterSrc`, `reducedMotion` 동작을 필수 메타로 둔다(§7.2). 에이전트는 **페이지 합계 cost ≤ 8, 동시 활성 cost-4 이상 프리셋 ≤ 1**을 지킨다 [inf]. 검증 스크립트가 이를 정적으로 검사한다.
23. 팔레트는 IQ 코사인 팔레트(12 float) 또는 토큰 색 3–5개 그라데이션으로만 받는다. 셰이더 내부에 하드코딩한 색은 금지한다(디자인 토큰 연동) [inf].

---

### 확인 못 한 것과 후속
- Khronos 컨텍스트 손실 위키 원문(403). MDN 요약으로 대체했다.
- Chrome 컴포지터 clip-path 애니메이션의 안정판 마일스톤.
- Safari 26의 WebGL 컨텍스트 한도 현재값(과거 16).
- 모바일 GPU에서 fbm 옥타브와 워프 단계별 ms 실측. 이전 노트 `shader_cost_probe.md` 방식으로 기기 매트릭스를 측정해야 한다.
