# WebGL 이펙트 라이브러리의 기법 조사: 싸고 안정적으로 극적인 화면을 만드는 법 (조사일 2026-12-10)

대상은 로컬 클론 네 개다. 읽기만 했고, 빌드나 스크립트 실행은 하지 않았다.

- **Paper Shaders**: `paper-src/packages/shaders/src`(이하 `P/`), React 래퍼 `paper-src/packages/shaders-react/src`(이하 `PR/`)
- **React Bits**(rb2 판, ts-tailwind): `registries/rb2/src/ts-tailwind/`(이하 `RB/`). 배경은 `RB/Backgrounds/<Name>/<Name>.tsx`에 있고, 아래에서는 `Name:line`으로 줄였다. **Commons Clause 라이선스**이므로 기법만 적고 코드는 옮기지 않았다.
- **OGL**: `ogl-src/src`(이하 `O/`)
- **ShaderGradient**: `shadergradient-src/packages/shadergradient/src`(이하 `SG/`)

모든 경로는 `C:/Users/user/AppData/Local/Temp/claude/s/911083696533/scratchpad/` 아래에 있다. 줄 번호는 클론 시점 기준이다. `[inf]`는 코드에서 직접 확인하지 않은 추론이다.

React Bits 배경 68개 중 일부는 서브에이전트 두 개가 나눠 읽었다. 그 결과 가운데 LiquidEther, Silk, LightPillar, PrismaticBurst, DarkVeil의 줄 번호는 직접 다시 확인했다. 패턴 개수(§2.4)는 전부 grep으로 직접 셌다.

함께 볼 노트:
- `shader_cost_probe.md`: 블록별 실측 비용
- `shader_libraries.md`: SFX 라이브러리
- `sfx_engine_internals.md`: shaders.com 엔진
- `shader_practice_external.md`: LYGIA, postprocessing

---

## 0. 한눈에 보는 결론

1. **"극적인 화면"의 대부분은 전체 화면 삼각형 하나에 프래그먼트 셰이더 하나다.**
   - Paper 30개 셰이더는 전부 프레임당 draw 1회다(`P/shader-mount.ts:330`).
   - React Bits 배경 68개 중 약 절반도 단일 패스다.
   - 다중 패스는 세 가지 경우에만 쓴다: 저해상도 필드 + 합성, 블룸, 시뮬레이션.
2. **비용은 해상도로 제어한다.**
   - Paper는 `maxPixelCount` 기본값 1920×1080×4(약 830만 px)와 `minPixelRatio` 2를 쓴다(`P/shader-mount.ts:3,54-62,279-283`).
   - React Bits는 DPR을 2로 캡하고(47/68), `PIXEL_BUDGET` 2.4e6(√ 스케일), `MAX_RENDER_DIM` 2400을 쓴다.
   - 비싼 효과는 0.25~0.75 배율의 FBO에 그리고 업스케일한다.
3. **안정성 패턴은 이미 표준화되어 있다.** React Bits rb2 판에서 각 패턴을 쓰는 파일 수(68개 중):

   | 패턴 | 파일 수 |
   |---|---|
   | ResizeObserver | 68 |
   | IntersectionObserver | 67 |
   | prefers-reduced-motion | 66 |
   | 인트로/리빌 | 63 |
   | visibilitychange | 58 |
   | 프레임레이트와 무관한 지수 감쇠(`1-exp(-dt/τ)`) | 55 |
   | lightMode | 51 |
   | 컨텍스트 손실 처리 | 20(복구까지 하는 파일은 19) |

   Paper는 IO, visibility, ResizeObserver, visualViewport는 처리한다. 대신 **컨텍스트 손실과 reduced-motion은 처리하지 않는다**.
4. **결정적 정지 화면.** Paper는 `speed=0`이면 rAF를 아예 돌리지 않는다. `frame`(ms 단위 시간)을 주면 같은 그림이 나온다(`P/shader-mount.ts:19,49,510-515`). 셰이더마다 `firstFrameOffset`이라는 "보기 좋은 0번 프레임" 상수를 넣어 둔다(`P/shaders/mesh-gradient.ts:103`, `metaballs.ts:82`, grain-gradient 153, warp 92 등 7개). Pottery 에이전트의 스크린샷 평가와 포스터 생성에 그대로 쓸 수 있는 설계다.
5. **로고와 도형 마스크는 CPU에서 한 번 전처리해 텍스처 채널에 굽는다.** Paper의 liquid metal과 gem smoke는 512px 작업 해상도에서 Poisson 방정식을 SOR 40회로 푼다. heatmap은 박스 블러 다중 패스를 쓴다. React Bits MetallicPaint도 같은 방식(512, 40회)이다. 원시 도형은 셰이더 안의 SDF 수식으로 처리한다.
6. **밴딩 대책은 거의 공통이다.** 최종 출력에 ±0.5/255 해시 디더를 더한다. Paper는 12개 셰이더가 `colorBandingFix`를 쓰고, React Bits는 23개 이상이 같은 처리를 한다. "그레인"은 별도 디자인 파라미터로 둔다.
7. **색 보간 공간은 라이브러리마다 다르다.**
   - Paper는 OKLCH 헬퍼를 정의만 하고 **어느 셰이더에서도 쓰지 않는다**. 색은 sRGB 값 그대로 섞는다.
   - React Bits에서는 Aurora, Grainient, Antigravity, DotField가 OKLab/OKLCH 램프를 쓴다. LiquidEther와 MagicRings는 정확한 sRGB→linear 변환을 쓴다.

---

## 1. Paper Shaders

### 1.1 ShaderMount 내부 (`P/shader-mount.ts`, 814줄)

**컨텍스트와 지오메트리**
- WebGL2 컨텍스트 속성은 `antialias:false, depth:false, stencil:false`이다(94-99).
- `UNPACK_PREMULTIPLY_ALPHA_WEBGL=true`로 둔다(105). 셰이더도 premultiplied 색을 출력한다(예: `mesh-gradient.ts:127`).
- 지오메트리는 삼각형 2개(정점 6개)짜리 쿼드다(144). React Bits와 OGL은 정점 3개짜리 큰 삼각형을 쓴다(`O/extras/Triangle.js:6`, `Aurora:330`). [inf] 차이는 대각선 경계의 헬퍼 픽셀 정도라 사소하다.
- 프레임당 `clear` 1회와 `drawArrays(TRIANGLES,0,6)` 1회뿐이다(318, 330). 패스, FBO, 블렌드는 없다.

**렌더 루프**
- `currentFrame += dt*currentSpeed`(313-315)이고, `u_time = currentFrame*0.001`이다(321).
- `currentSpeed`가 0이면 rAF를 끊는다(333-337, 538-542). 즉 정적 셰이더는 반복 비용이 0이다.
- 일시정지 조건은 `ownerDocument.hidden || !isInViewport`다(524-527).
- `setFrame`은 시간을 덮어쓰고, 애니메이션 중이 아닐 때만 즉시 1회 렌더한다(510-515, 567-572).
- 음수 speed를 넣으면 역재생된다(19).

**유니폼 캐싱과 업로드**
- 위치는 생성 시 한 번만 조회한다. `u_time`, `u_pixelRatio`, `u_resolution`과 사용자가 준 키만 대상이다(150-170).
- `setUniformValues`는 `uniformCache`와 깊은 배열 비교로 **바뀌지 않은 값은 업로드를 건너뛴다**(417-438). 이미지는 `src` 앞 200자와 크기를 캐시 키로 쓴다(430-433).
- 프레임마다 올리는 값은 `u_time` 하나다. 해상도와 pixelRatio는 `resolutionChanged`일 때만 올린다(324-328).
- 배열 길이로 타입을 추론한다. 2/3/4는 vec, 9/16은 mat, 배열의 배열은 평탄화한다(449-491).
- OGL도 같은 개념을 쓴다. 유니폼 위치별 마지막 값을 renderer.state에 캐시하고 중복 호출을 막는다(`O/core/Program.js:234-253`).

**리사이즈, DPR, maxPixelCount**
- ResizeObserver가 `devicePixelContentBoxSize`를 우선 쓴다(189-208). 실제 물리 픽셀 수를 알 수 있기 때문이다.
- 지원하지 않는 브라우저(Safari)에서는 `max(dpr, minPixelRatio) × pinchZoom`으로 계산하고, 브라우저 줌을 추정해 곱한다(256-276, 780-814).
- `minPixelRatio`(기본 2)는 1x 화면에서도 2x로 렌더해 AA를 얻기 위한 값이다(50-54, 253).
- 총 픽셀 수가 `maxPixelCount`를 넘으면 √비율로 줄인다(278-283).
- `visualViewport` resize가 오면 RO를 다시 붙여 핀치 줌을 반영한다(116, 229-236).
- 크기가 바뀌면 즉시 1회 렌더해 깜빡임을 막는다(296-297).
- CSS는 `@layer paper-shaders`로 주입한다. 캔버스를 `position:absolute; inset:0; z-index:-1; contain:strict`로 두고, 부모에서 `border-radius`를 상속받는다(695-712).

**가시성**
- IntersectionObserver를 쓰고, 문서의 `defaultView`에서 생성해 iframe과 PiP도 지원한다(210-221).
- `visibilitychange`도 처리한다(130, 574-576). rootMargin은 없다. 즉 사전 워밍업을 하지 않는다.

**텍스처**
- 이미지 유니폼을 받으면 텍스처 유닛을 이름별로 순서대로 배정한다(396-399). 설정은 `CLAMP_TO_EDGE`, `LINEAR`다(408-411).
- 유니폼 이름이 `mipmaps` 목록에 있으면 `generateMipmap`을 호출하고 `LINEAR_MIPMAP_LINEAR`로 둔다(359-362). 이미지 필터 7종이 `u_image`를 이 목록에 넣는다: fluted-glass, gem-smoke, heatmap, lens-distortion, liquid-metal, paper-texture, water(`PR/shaders/*.tsx`).
- `${name}AspectRatio` 유니폼을 자동으로 채운다(162-166, 378-384).
- 노이즈 텍스처는 128×128 팔레트 PNG를 base64로 인라인한 것이다(`P/get-shader-noise-texture.ts`, 파일 23KB).
  - R/G/B 채널에 서로 다른 난수가 들어 있고, `floor(p)/100 + fract`로 래핑해 읽는다(`P/shader-utils.ts:42-55`).
  - 사용하는 셰이더는 9개 이상이다: grain-gradient, god-rays, metaballs, smoke-ring, voronoi, warp, pulsing-border, dot-orbit, halftone-cmyk, paper-texture.
  - 해시를 ALU로 계산하는 대신 텍스처를 한 번 읽는 쪽을 택한 것이다.
- React 래퍼 쪽 처리:
  - 문자열 URL은 이미지로 로드하고 `decode()`가 끝날 때까지 기다린다(`PR/shader-mount.tsx:80-118`).
  - 짧은 변이 1024px 미만인 이미지는 1024로 키운다. SVG를 충분한 해상도로 래스터화하려는 목적이다(`PR/set-min-image-size.tsx:5-15`).

**정밀도**
- `getShaderPrecisionFormat(FRAGMENT, MEDIUM_FLOAT)`가 23비트 미만이면 소스의 `mediump`/`lowp`를 정규식으로 `highp`로 바꾼다(655-664). 주석은 10비트 mediump에서 셰이더가 깨진다고 설명한다.

**컨텍스트 손실**
- `webglcontextlost`/`restored` 리스너가 **없다**.
- dispose 시에는 `WEBGL_lose_context.loseContext()`로 드로잉 버퍼를 즉시 해제한다(610).
- React 래퍼에도 없다(grep 결과 0건).

**번들**
- `sideEffects:false`라 셰이더 모듈 단위로 tree-shaking이 된다.
- 셰이더 소스 파일은 4~31KB다(`wc -c`): mesh-gradient 5.9KB, liquid-metal 31KB(전처리 JS 포함), gem-smoke 29KB, paper-texture 23KB.
- GLSL은 템플릿 문자열이고 압축하지 않는다 [inf: 배포 번들에서도 GLSL 공백은 남는다].
- 노이즈 텍스처 23KB는 그 텍스처를 쓰는 셰이더끼리 공유한다.

### 1.2 공통 좌표계 (`P/vertex-shader.ts`, `P/shader-sizing.ts`)

정점 셰이더가 sizing 유니폼으로 여러 UV를 미리 계산해 varying으로 넘긴다.
- sizing 유니폼: `u_fit`(none/contain/cover), `u_scale`, `u_rotation`, `u_originX/Y`, `u_offsetX/Y`, `u_worldWidth/Height`
- varying: `v_objectUV`, `v_responsiveUV`, `v_patternUV`, `v_imageUV`(`P/vertex-shader.ts:21-27, 142-151`)

기본값은 두 종류다. "object"는 contain에 비율 고정이고, "pattern"은 fit=none에 픽셀 기반이다(`P/shader-sizing.ts:25-47`). 프래그먼트 셰이더는 자기에게 맞는 UV 하나만 고른다.

dithering과 image-dithering은 예외다. `u_pxSize`가 실제 픽셀 크기로 유지되도록 `gl_FragCoord`에서 그리드를 직접 계산한다(`dithering.ts:11-13, 112-115`).

### 1.3 Paper 셰이더 30종: 핵심 알고리즘과 유니폼

공통 사항:
- 모든 셰이더는 sizing 유니폼과 `u_time`(애니메이션되는 셰이더만)을 받는다.
- 색 배열 유니폼은 `u_colors[N]`(vec4)과 `u_colorsCount`(float)다.
- 표의 "루프"는 픽셀당 최대 반복이고, 근거는 grep으로 확인한 `for` 줄이다.

| 셰이더 | 핵심 알고리즘 | 주요 유니폼 | 픽셀당 루프 |
|---|---|---|---|
| mesh-gradient | 색점 N개(최대 10)가 sin/cos 궤적으로 움직인다. 가중치는 역거리 `1/(d^3.5)`다. 그 전에 중심부 가중 sin 워프를 2회 걸고(108-111), 반경에 비례하는 회전(swirl)을 준다(113-117). value-noise 그레인으로 점 위치를 흔든다(grainMixer). 흑백 그레인 오버레이를 얹는다(142-154) | distortion, swirl, grainMixer, grainOverlay | 2 + 10 |
| static-mesh-gradient | 같은 IDW에 시드로 정한 위치, X/Y sine 워프, mixing(선명도)을 더한다 | positions, waveX/Y(+Shift), mixing, grain* | 2 + 10 + 10 |
| grain-gradient | 도형 필드 7종(wave/dots/truchet/corners/ripple/blob/sphere, 202-290)의 경계를 fbm으로 흔든다. fbm은 텍스처 value noise 3옥타브를 4채널로 묶은 것이다(116-135). simplex와 섞은 그레인 노이즈를 shape에 더한 뒤(291-303) 계단식 색 램프와 `fwidth` AA로 칠한다(305-320). 그레인은 `gl_FragCoord` 기반이라 스케일링에 반응하지 않는다(22) | softness, intensity, noise, shape | 3 + 7 |
| dithering | 패턴 7종(simplex/warp/dots/wave/ripple/swirl/sphere)을 1비트로 양자화한다. random 또는 Bayer 2×2/4×4/8×8 상수 배열을 쓴다(75-103, 253-259) | shape, type, pxSize, colorBack/Front | warp 5 |
| god-rays | 극좌표 각도를 따라 value noise를 계산한다. 반경 방향으로 흐르는 두 노이즈를 곱해 광선을 만든다(88-95, 124-126). 중앙 글로우를 두고, 색마다 alpha-over와 additive를 `u_bloom`으로 섞는다(118-140) | density, spotty, intensity, midSize, midIntensity, bloom, colorBloom | ≤5 색 |
| metaballs | 공 N개(최대 20)를 노이즈 경로로 움직인다. `pow(1-0.5d, p)` 커널을 합산하고 0.4에서 `fwidth` 임계로 잘라 "끈적한" 경계를 만든다. 색은 커널 가중 평균이다(89-123) | count(분수면 마지막 공이 작아짐), size | 20 |
| liquid-metal | 전처리한 엣지 그라디언트 텍스처(R=Poisson 엣지 그라디언트, G/A=불투명도)를 쓴다. 3×3 엣지 블러(119-, 177)를 거친 뒤 엣지 값, UV, 시간으로 줄무늬 위상을 정하고 R/B 채널을 따로 시프트(분산)한다. 색 변화 함수는 줄무늬 경계마다 `smoothstep + fwidth`를 쓴다(82-103, 338-359). tint는 color burn이다. 이미지 대신 `u_shape`로 내장 원/데이지/다이아몬드/메타볼을 쓸 수도 있다 | repetition, softness, shiftRed/Blue, distortion, contour, angle, shape, isImage, colorTint | 엣지 블러 9, 5 |
| gem-smoke | liquid metal과 같은 Poisson 전처리를 쓴다(R=엣지, G=알파). 9×9 블러(92-94)와 내부/외부 연기 노이즈 5옥타브를 계산하고, 도형 안팎에 다른 워프를 건다 | inner/outerDistortion, inner/outerGlow, colorInner, offset, angle, size, shape | 81 + 9 + 5 + 4 |
| heatmap | 전처리 텍스처(R=윤곽, G=큰 블러, B=작은 블러)를 쓴다. 각도 방향으로 흐르는 열 파동을 블러 채널로 도형 안팎에 번지게 하고, 10색 램프로 칠한다 | contour, angle, noise, innerGlow, outerGlow | 10 |
| halftone-dots | 이미지 휘도를 셀 중심에서 샘플해 점 반경으로 쓴다. 사각/육각 그리드, 4가지 스타일(classic/gooey/holes/soft), 서브샘플 루프(248-249) | type, grid, size, radius, contrast, originalColors, inverted, grain* | 서브샘플 |
| halftone-cmyk | CMYK 분해 후 채널별로 회전한 스크린에 점을 찍는다. 이웃 3×3 셀을 두 번 검사한다(250-251, 277-278). flood와 gain으로 잉크를 조절한다 | colorC/M/Y/K, size, contrast, softness, gridNoise, flood*, gain*, type | 9 × 2 |
| fluted-glass | 줄무늬 그리드(5종)마다 굴절 형태(5종: prism/lens/contour/cascade/flat)로 이미지 UV를 휜다. 한 방향 가우시안 블러는 MAX_RADIUS 50이고 실제 반경은 3σ다(115-126). 그림자/하이라이트 스트로크, 여백 마스크, `dFdx`로 밉 선택(288) | size, shape, angle, distortionShape, distortion, shift, stretch, blur, edges, margin*, shadows, highlights | 블러 최대 50 |
| lens-distortion | 배럴/핀쿠션 워프 후 색 레이어 최대 50장을 펼쳐 색수차를 만든다(276). 레이어마다 스펙트럼 색, 반경/선형 방향, swirl, 초점 영역을 둔다 | spread, bias, angle, perspective, count, dispersion*, focus*, swirl, noise*, lensBulge, lensCircle | 50 |
| water | 커스틱 6회 반복(87)과 simplex 웨이브로 이미지 UV를 휘고 하이라이트를 더한다. 이미지가 없으면 독립 텍스처로 동작한다 | caustic, layering, edges, waves, highlights, size | 6 |
| paper-texture | 거칠기(텍스처 값 노이즈, 줄 정렬), 섬유(fbm 4옥타브의 기울기 크기, `P/shader-utils.ts:94-131`), 접힘, 주름, 구김(보로노이 계열, 최대 15면), 얼룩을 합성한다. 결과로 법선을 만들고 빛 방향으로 음영을 준다. 이미지 필터로도 쓴다 | roughness*, fiber*, folds*, wrinkles*, crumples*, drops, seed, angle, blending, distortion, clip | 4 + 5 + 9 + 15… |
| image-dithering | 이미지에 random/Bayer 디더를 걸고 2/3/다색 팔레트나 원본색을 쓴다 | type, pxSize, colorSteps, originalColors, inverted | – |
| perlin-noise | 3D Perlin fbm. 옥타브 수, persistence, lacunarity를 노출한다(141) | octaveCount(1-8), persistence, lacunarity, proportion, softness | ≤8 |
| simplex-noise | simplex 2개를 조합해 다색 계단 램프를 만든다 | stepsPerColor, softness | 10 |
| neuro-noise | 회전과 sin을 15회 반복해 거미줄 같은 발광선을 만든다(59). 출처는 zozuar의 트윗(33) | brightness, contrast, colorFront/Mid/Back | 15 |
| warp | 기본 패턴(checks/stripes/edge)에 노이즈 워프와 swirl 반복(최대 20, 102)을 건다 | proportion, softness, shape, shapeScale, distortion, swirl, swirlIterations | 20 |
| swirl | 극좌표 밴드에 비틀림과 노이즈를 건다 | bandCount, twist, center, proportion, softness, noise* | 10 |
| spiral | 극좌표 나선. 획 두께, 테이퍼, 캡을 `dFdx`로 AA한다 | density, distortion, strokeWidth/Taper/Cap, noise*, softness | – |
| smoke-ring | 링 SDF에 노이즈 레이어 최대 8개 | thickness, radius, innerShape, noiseIterations, noiseScale | 8 + 10 |
| voronoi | 2패스 보로노이(3×3 탐색 후 5×5 경계 거리, 84-105). 셀 색, 갭, 내부 글로우 | stepsPerColor, distortion, gap, glow, colorGap/Glow | 9 + 25 |
| pulsing-border | 둥근 사각 테두리 SDF를 따라 색 스팟을 돌린다(색 × 스팟 루프). 연기와 펄스를 더한다 | roundness, thickness, softness, margin*, intensity, bloom, spots, spotSize, pulse, smoke* | 5 × 4 |
| color-panels | 중심축 둘레로 회전하는 반투명 패널(의사 3D). 패널 21장 × 2세트 루프(178-218) | density, angle1/2, length, edges, blur, fadeIn/Out, gradient | 42 |
| dot-grid / dot-orbit / waves / static-radial-gradient | 정적 그리드 도형 / 셀 안에서 궤도 운동하는 점(3×3 탐색) / 지그재그-사인 선 / 초점 이동 방사 그라디언트 | 각각 크기, 간격, 형태 | 낮음 |

**이미지 입력 셰이더와 처리 방식**

`u_image` + `u_imageAspectRatio`를 받고 `v_imageUV`(fit과 sizing이 반영된 UV)로 샘플하는 셰이더는 11개다:
fluted-glass, halftone-dots, halftone-cmyk, image-dithering, lens-distortion, water, paper-texture, liquid-metal, gem-smoke, heatmap(뒤 셋은 **전처리 이미지** 필수), dithering(이미지 없음).

- 일반 이미지 필터는 premultiplied RGBA를 그대로 샘플한다.
- liquid-metal, gem-smoke, heatmap은 `toProcessed*()`로 이미지를 미리 가공한다. 출력은 채널에 의미를 담은 PNG다:
  - `toProcessedLiquidMetal`(`liquid-metal.ts:391-`)
  - `toProcessedGemSmoke`(`gem-smoke.ts:297-`)
  - `toProcessedHeatmap`(`heatmap.ts:297-`)
- 7종은 밉맵을 켠다. 셰이더 안에서는 `dFdx(v_imageUV)`로 샘플 폭을 조절한다(예: `liquid-metal.ts:150`, `heatmap.ts:198`).

### 1.4 품질 관련 관행 (Paper)

- **AA는 `fwidth`로 한다.** 거의 모든 경계 smoothstep의 폭에 `fwidth`를 더한다(grep 기준 25개 이상 위치). MSAA는 끄고(`antialias:false`), 대신 minPixelRatio 2를 쓴다.
- **밴딩.** `colorBandingFix`는 `gl_FragCoord` 해시로 ±0.5/256을 더한다(`P/shader-utils.ts:58-60`). 12개 셰이더가 쓴다: color-panels, god-rays, liquid-metal, metaballs, neuro-noise, perlin, pulsing-border, simplex, smoke-ring, spiral, swirl, warp. mesh-gradient 계열은 그 대신 `grainOverlay`를 노출한다.
- **정밀도 선언.** 대부분 `mediump`이고, grain-gradient, color-panels, pulsing-border는 `lowp`, heatmap은 `highp`다. 런타임에 기기의 mediump가 23비트 미만이면 전부 highp로 올린다.
- **시간 오프셋.** 셰이더마다 `firstFrameOffset`(41.5, 2503.4 등)을 둔다. `frame=0`일 때도 미리 골라 둔 좋은 구도가 나온다.

---

## 2. React Bits 배경 68개

### 2.1 공통 스캐폴드 (rb2 판)

rb2 판은 예전 OGL/three 의존을 대부분 걷어냈다. 68개 중 raw WebGL2가 61개, three 2개(ColorBends, Hyperspeed), ogl 3개(EvilEye, MicroSlats, PatternWaves), WebGPU 래퍼 `vgpu` 2개(AeroShards, ShapeWaves), Canvas2D/DOM 2개(ShapeGrid, GridMotion)다.

Aurora(`Aurora:263-527`)를 대표로 보면 구조는 다음과 같다.
- **settingsRef 패턴.** props를 매 렌더 `settingsRef.current`에 넣는다(307-308). GL 초기화 effect는 의존성이 `[]`로 한 번만 돈다. 두 번째 effect는 props가 바뀔 때마다 `wake()`만 부른다(514-516). **prop이 바뀌어도 GL을 재생성하지 않는다.**
- **유니폼 위치 수집.** `getActiveUniform`으로 활성 유니폼 위치를 전부 모은다(254-259, 43/68). Paper와 달리 **매 프레임 모든 유니폼을 다시 올린다**(371-390). 캐싱은 하지 않는다.
- **CSS 색 파싱.** 1×1 Canvas2D "probe"에 `fillStyle`로 그려 읽고 캐시한다(334-351, 35/68). 어떤 CSS 색 문법이든 RGB로 바꿀 수 있다.
- **dt 처리.** `dt`를 [0.0005, 0.05]초로 클램프하고(397), 탭 복귀 시 `last=0`으로 리셋한다(462).
- **reduced-motion.** `matchMedia`를 한 번 읽는다(335). 결과가 reduce면 시계를 멈추고, reveal을 1로 두고, 포인터 반응을 끈다(405-416).
- **리사이즈.** `min(dpr prop || devicePixelRatio, 2)`이고, RO가 즉시 렌더한다(426-437).
- **포인터.** window에 passive 리스너를 단다. 컨테이너 밖 판정, 터치의 pointerup 해제를 처리하고, 진입 순간에는 스냅한다(439-459, 476-480).
- **정리.** 캔버스가 DOM에서 빠졌을 때만 `loseContext()`를 부른다(510). StrictMode에서 이중 마운트될 때 컨텍스트를 잃지 않기 위해서다 [inf].

변형 스캐폴드는 세 가지다(서브에이전트 보고).
- **B형**: `PIXEL_BUDGET`으로 해상도를 제한한다. 리사이즈는 다음 rAF로 미룬다. 컨텍스트를 잃으면 `setGeneration`으로 React 리마운트를 한다. 예: Antigravity:580/825-833, LiquidEther:797.
- **C형**: 캔버스를 직접 만들고 tick을 상시 돌리되, 변화가 없는 프레임이 N번 이어지면 렌더를 건너뛴다. 예: CRTWarp:783-786, GradientWaves.
- **busy 판정형**: 에너지나 움직임이 임계값 아래로 내려가면 rAF를 잠재운다. 예: LiquidEther:692-694, Ballpit(0.8초 정지 후).

### 2.2 기법별 분류 (주 기법 기준, 68개)

| 분류 | 개수 | 파일 |
|---|---|---|
| 사인/플라즈마/반복 삼각함수/해석적 패턴 | 20 | Balatro, ColorBends, Iridescence, CRTWarp, FloatingLines, GradientBlinds, Heatwave, LightRays, AcidSquares, HoloMosaic, LightTunnel, LineSpiral, LineWaves, LiquidChrome, MoltenMetal, Radar, RippleGrid, Scanner, Silk, WebThreads |
| 도메인 워프 fbm / 노이즈 필드 | 10 | Aurora, Dither, FluxLines, Grainient, Beams, Lightning, Orb, SideRays, SoftAurora, Galaxy(해시 셀 별밭) |
| 레이마칭 / 볼류메트릭 / 3D 광선 | 9 | Ferrofluid, GradientWaves, LightPillar, Lightfall, NeonGlyphs, Plasma, PlasmaWave, Prism, PrismaticBurst. 해석적 광선 교차로는 GridScan, Ballpit |
| 파티클 / 인스턴싱 지오메트리 | 15 | Antigravity, Ballpit, DotField, DotGrid, GhostFibers, AeroShards, Hyperspeed, MagicRings, MagnetLines, Particles, PixelSnow, SlicedWaves, Threads, Topography, Waves |
| 피드백 / ping-pong 시뮬레이션(GPU) | 주 2 + 보조 9 | 주: LiquidEther, MicroSlats. 보조: Balatro, CRTWarp, FaultyTerminal, Ferrofluid, LiquidChrome, PatternWaves, PixelBlast, NeonGlyphs(시간 누적), Topography(조각) |
| CPU 시뮬레이션 | 10 | DotGrid, Ballpit, GridDistortion, Iridescence, LetterGlitch, Antigravity, MagnetLines, PixelSnow, ShapeWaves, Waves |
| 디더링 / ASCII / 픽셀 / 글리프 | 7 | Dither, FaultyTerminal, GradientASCII, LetterGlitch, PixelBlast, PatternWaves, ShapeWaves. 보조로 HoloMosaic, Balatro(픽셀화) |
| 블룸 등 후처리(FBO 위) | 보조 약 20 | Beams, DarkVeil, GhostFibers, GridScan, Hyperspeed, LightPillar, CRTWarp, GradientASCII, AeroShards, Lightfall, LineSpiral, NeonGlyphs, PixelSnow, PlasmaWave, PrismaticBurst, Radar, Silk, Topography, ShapeWaves, MagicRings |
| 이미지 / 텍스처 기반 | 2 | GridDistortion, EvilEye(노이즈 베이크) |
| 신경망 필드 | 1 | DarkVeil(CPPN, 약 30개의 mat4×vec4, `DarkVeil:79-98`) |
| Canvas2D / DOM | 2 | ShapeGrid, GridMotion |

**`gl.POINTS`는 0/68이다.** 파티클은 전부 인스턴스 쿼드(`drawArraysInstanced`)에 프래그먼트 SDF로 모양을 그린다. Lines 프리미티브도 0이다. 선은 쿼드 스트립에 미분 기반 AA로 그린다.

### 2.3 대표 10여 개 상세

| 효과 | 알고리즘 | 패스 | 루프/비용 | 해상도/DPR | 품질 노브와 메모 |
|---|---|---|---|---|---|
| **Aurora** | x축 1D simplex 리본. 워프 1회 + 2옥타브로 "hem" 높이를 정한다. `smootherstep`으로 수직 몸통을 만들고, 레이어끼리는 screen 합성(`1-(1-a)(1-b)`)을 한다(158-182) | 1 | 레이어 ≤3 × snoise 4 = 12 | DPR ≤2 | layers, blend, glow, amplitude, brightness, intro, lightMode. OKLCH 램프(112-139), 디더(189) |
| **Silk** | 사인 필드. 1/4 해상도 RGBA8 글로우 필드에 밉을 생성하고(`Silk:442-449`), 합성에서 밉 1-4를 `textureLod`로 읽어 싼 블룸을 만든다. 패턴을 3회 평가해 유한차분 법선을 구하고 Blinn 광택을 준다 | 2 | 패턴 × 3 | 필드 = canvas/4 | 클릭 파동 4슬롯 |
| **DarkVeil** | CPPN 신경망 필드를 RGBA16F 밉 FBO(quality 0.5, 최대 90만 px)에 그리고, 합성에서 LOD 4탭 블룸과 시인을 더한다 | 2 | mat4 약 30회 | 0.5배 | float 타깃이 없을 때만 디더(428) |
| **Plasma** | 꼬인 셸 밀도를 60스텝 누적 마칭한다(90-103). `x/(1+x)`로 인코딩하고 디더한 뒤, 합성에서 디코드와 톤맵을 한다 | 2 | 60 | quality 0.75, 최대 160만 px | 해상도로 상한을 둔다 |
| **LightPillar** | 볼류메트릭 글로우. 80스텝 × cos 워프 `uDetail`(≤6)회(91-137). RGBA16F 밉 FBO를 CSS × 0.35/0.5/0.6으로 잡고(DPR을 곱하지 않음), 9탭 바이큐빅 업스케일과 LOD 3-6 블룸을 더한다 | 2 | 80 × 6 | 0.35-0.6 | **FPS 거버너**(510-525): 25ms 넘는 프레임 20회면 ×0.85(최소 0.5), 빠른 프레임 180회면 회복 |
| **PrismaticBurst** | 44스텝 마칭, 스텝마다 sin 6개와 그라디언트 텍스처 1회. 4단 블룸, 바이큐빅 업스케일 | 6+ | 44 | quality 0.35/0.5/0.7 × 거버너 | 거버너(765-780): 1/40초 초과면 축소, 1/55초 미만이면 ×1.1 |
| **Galaxy** | 해시 셀 별밭. 레이어(기본 4, 최대 8) × 3×3 이웃 = 최대 72회의 `Star()`(164-252). `#define` 조합 8종을 지연 컴파일하고, 인트로에 워프 속도 부스트를 준다 | 1 | ≤72 | ≤2 | layers |
| **LightRays** | 각도 방향 사인 4개, 선택적 value-noise 안개 2회, 커서 그림자 원뿔. 기여가 0.0015 미만이면 조기 종료한다(167-170) | 1 | 낮음 | `PIXEL_BUDGET` 2.4e6, 밀도/선명도에 따라 해상도 결정(406-413) | 컨텍스트 복구 |
| **Dither** | 디더 셀 해상도에서 웨이브 패스로 `fbm(p+fbm(p))`(Perlin 8회, 147-161)를 계산해 16비트 값을 RG8에 패킹한다(203). 전체 해상도 패스에서 Bayer 8/4/2 또는 5가지 임계 패턴으로 팔레트를 양자화한다(221-310) | 2 | 셀당 8 | 셀 해상도 | 트레일은 16슬롯 vec3 유니폼 리스트(169, 569-594), 리플 4개 |
| **PixelBlast** | 셀(8·pixelSize)당 텍셀 1개. 3D value noise 5옥타브와 클릭 리플 10개를 계산하고, 전 프레임과 ping-pong해 호버 트레일을 감쇠시킨다(16비트를 RG8에 패킹). 메인 패스는 Bayer 8×8과 도형 마스크 6종 | 2 | 셀당 40 해시 | 셀 해상도 | float 타깃 불필요 |
| **Grainient** | 도메인 워프 그라디언트 노이즈를 1/2 해상도로 그린다(노이즈 4회, silk 재조명 시 12회). 전체 해상도에서 그레인을 합성한다. OKLab 보간(152-222), lightMode 들어올림 | 2 | 4-12 | 0.5배 | stir 24 + twirl 4 유니폼 |
| **LiquidEther** | 안정 유체(§3.4) | 약 37-42 draw | Jacobi 32 | sim = CSS × resolution × 0.5, ≤14만 셀 | 무에너지 시 수면 |
| **Ferrofluid** | 스프링 시뮬(RGBA16F ping-pong, 서브스텝 8) → 81탭 max 필터 → 높이장 마칭(바운드 청크 64 × 48스텝 + 이분법 4) | 3 | **가장 비쌈** | 전체 해상도 | float 없으면 시뮬 생략 |
| **NeonGlyphs** | 슬랩 경계 볼류메트릭 마칭 56스텝, 아틀라스 글리프 조회, 6단 블룸, 시간 누적 ping-pong, 색수차 3탭 | 다수 | 56 + 후처리 | 1.5×CSS 상한 | **가장 비쌈** |

**명백히 비싼 것:**
- 픽셀당 긴 루프: Ferrofluid, NeonGlyphs, AeroShards, GhostFibers(쿼드 5.6만 개 오버드로), Prism(100스텝), PrismaticBurst, Plasma, Lightning(8옥타브 × 볼트 여러 개), Lightfall, GradientWaves(56/84/120스텝), Topography, FaultyTerminal(색수차를 켜면 `digit()` 30회)
- CPU 병목: Ballpit(PGS 물리, 인스턴스 최대 4000개 정렬), MagnetLines(스프링 3만 개 @240Hz), ShapeGrid(셀마다 `shadowBlur`)

**노출되는 품질 노브:** `dpr`, `quality`(0.35-0.75), `resolution`, `detail`/`uDetail`(반복 수), `layers`, 스텝 등급(GradientWaves), 메시 해상도(AcidSquares), sim `resolution`과 `quality`(SplashCursor: low/medium/high). FPS 기반 자동 저하는 LightPillar와 PrismaticBurst 두 개뿐이다.

### 2.4 안정성 패턴 개수 (68개 파일, grep으로 직접 셈)

| 패턴 | 개수 | 비고 |
|---|---|---|
| ResizeObserver | 68 | |
| IntersectionObserver | 67 | EvilEye만 없다 |
| pointermove 리스너 | 67 | |
| prefers-reduced-motion | 66 | ColorBends와 EvilEye는 없다. 처리 방식은 정지, 0.25-0.35배속(Hyperspeed, Antigravity, LiquidChrome, SoftAurora), 플리커 제거(Lightning) |
| 인트로(`intro` prop) | 63 | |
| `highp` 선언 | 62 | mediump 0개 |
| visibilitychange | 58 | |
| 지수 감쇠 `Math.exp(-dt` | 55 | 나머지 상당수는 스프링(서브스텝 120-240Hz) |
| lightMode | 51 | 대개 "종이 위 잉크" 분기: 휘도→알파, premultiplied 출력(`Aurora:191-197`) |
| DPR 2 캡(`Math.min(...devicePixelRatio..., 2)`) | 47 | 그 외는 `PIXEL_BUDGET`, `maxRatio`, `s.dpr` |
| `loseContext()` 정리 | 45 | |
| `getActiveUniform` 자동 수집 | 43 | |
| `paused` prop | 38 | |
| reveal/uReveal 유니폼 | 36 | 0→1 이징 후 셰이더에서 높이, 알파, 반경에 곱한다 |
| Canvas2D 색 probe | 35 | |
| `texImage2D` 사용 | 28 | |
| 전체 화면 큰 삼각형 버퍼 | 27 | 나머지는 `gl_VertexID` 코너 등 |
| ±1/255 디더 문자열 | 23 이상 | IGN 변형 포함 시 더 많다 |
| half/float 렌더 타깃 | 22 | |
| `webglcontextlost` | 20 | restored 19. CRTWarp는 플래그만 세운다 |
| sRGB 인코딩 함수 | 16 | |
| `drawArraysInstanced` 계열 | 14 이상 | |
| `KHR_parallel_shader_compile` | 9 | Antigravity, FloatingLines, Galaxy, HoloMosaic, LineSpiral, MagicRings, MagnetLines, NeonGlyphs, Topography |
| OKLab/OKLCH | 4 | Aurora, Grainient, Antigravity, DotField. 서브에이전트는 GradientASCII도 꼽았으나 grep으로는 확인하지 못했다 |
| `gl.POINTS` | 0 | |

**주의할 예외:** GridScan은 웹캠 모드에서 face-api.js와 모델 가중치를 jsDelivr CDN에서 **런타임에 받아오고** `getUserMedia`를 부른다(`GridScan:94-95, 1027-1058`). Pottery 산출물에 넣으면 안 되는 패턴이다.

---

## 3. 포인터 인터랙션 기법

### 3.1 스무딩과 관성

- **지수 감쇠(표준).** `follow = 1-exp(-dt/τ)`로 목표를 따라간다. τ 예시:
  - Aurora: 0.6초, 진입/이탈 reach는 0.9/1.4초(408-415)
  - Orb: 0.16초
  - LineSpiral: 0.06초
  - SoftAurora: 0.325초

  dt를 클램프하므로 프레임레이트와 무관하다.
- **스프링(질량-감쇠).** "물리적 손맛"이 필요할 때 쓴다. 고정 서브스텝(120-240Hz)으로 적분한다.
  - AcidSquares: 호버 k=90/c=19, 시선 k=30/c=11(938-951)
  - GridScan: k=42/c=11 @120Hz(702-713)
  - Lightning: k=120/c=19 @120Hz(536-543)
  - MagicRings: @240Hz(871-883)

  DotField는 암시적(backward Euler) 스프링 ω=18로 안정성을 확보한다(530-543).
- **프레임 의존 lerp(반례).** EvilEye(고정 0.05/프레임, 280), ColorBends(`dt*8`, 273-274). 그리고 OGL Flowmap의 `dissipation=0.98`은 **프레임당** 곱셈이라 120Hz 화면에서 두 배 빨리 사라진다(`O/extras/Flowmap.js:14, 138`) [inf: 고주사율 화면에서 확인 필요].
- **유휴 데모.** 포인터가 없을 때 자동으로 움직인다.
  - LiquidEther: Lissajous 배회와 돌풍, `autoResumeDelay` 후 0.8초 램프(611-669)
  - Antigravity: 자동 궤도
  - MagnetLines: idle wander

  reduced-motion이면 모두 끈다.

### 3.2 트레일 저장: 유니폼 링버퍼 vs 피드백 텍스처

| 방식 | 사례 | 비용과 특징 |
|---|---|---|
| **유니폼 배열 링버퍼**(최근 N점) | Dither 16(vec3, 569-594), MoltenMetal 16(점 사이 캡슐 보간, 123-143), GradientASCII 24 + 클릭 4, Grainient stir 24 + twirl 4 | 픽셀당 N회 거리 계산. 텍스처와 FBO가 필요 없다. N ≤ 16-24면 싸다. 캡슐 보간으로 빠른 움직임의 끊김을 막는다 |
| **클릭/리플 슬롯**(vec4 = 위치 + 시작시각 + 세기) | AcidSquares 8, RippleGrid 12, PixelBlast 10, HoloMosaic 6, 대부분 3-4 | 셰이더가 `t - t0`로 링 반경과 감쇠를 해석적으로 계산한다 |
| **GPU 피드백 텍스처**(ping-pong, 감쇠 곱) | OGL Flowmap(128² RGBA16F. 커서 위치에 속도 스탬프를 찍고 매 프레임 `×dissipation`, `O/extras/Flowmap.js:11-14, 137-147`), PixelBlast(셀 해상도, RG8 패킹), Balatro stir(RG16F, CSS/8, 최대 320, 포인터 경로를 따라 서브스텝, 450-456, 521-534) | 트레일 길이에 상한이 없고 비용이 일정하다. 대신 FBO 2개와 패스 1개가 더 든다. 저해상도로 충분하다 |
| **CPU 그리드 + 업로드** | Iridescence(48열 RG16F 이완 블러, 316-379), GridDistortion(최대 120열 RG32F를 매 프레임 `texSubImage2D`, 207-217), Waves(더러워진 행만 업로드, 548-559) | 물리를 JS로 쓰기 쉽다. 그리드가 작으면(수천 셀) 충분하다 |

### 3.3 리플과 변위

- 해석적 리플은 위 슬롯 방식이다. 반경 `c·(t-t0)`의 가우시안 링에 지수 감쇠를 곱한다. 대부분 이 방식이다.
- 파동 방정식 시뮬레이션:
  - LiquidChrome: RG16F, CSS/4(`SIM_CELL` 4, ≤512), 고정 1/120초 × 최대 4 서브스텝. 슬로프 패스를 거친 뒤 4탭 B-spline 바이큐빅으로 읽는다(145-164, 464, 555)
  - PatternWaves: 8px 셀, 60Hz, 입력 후 5초만 활성
  - ShapeWaves: CPU 60Hz
- 변위 적용 방식은 세 가지다:
  - 필드 기울기로 UV를 밀기(GridDistortion: 이미지 3회 샘플로 RGB 분리, 36-57)
  - 법선을 만들어 조명하기(LiquidChrome)
  - 정점을 밀기(Threads의 커서 "가르기", 112-117)

### 3.4 유체 시뮬레이션

**SplashCursor** (`RB/Animations/SplashCursor/SplashCursor.tsx`), Pavel Dobryakov식 계보 [inf]
- 품질 등급(66-70):

  | 등급 | sim | dye | 압력 반복 |
  |---|---|---|---|
  | low | 64 | 512 | 10 |
  | medium | 96 | 1024 | 16 |
  | high | 128 | 1440 | 20 |

  sim과 dye 값은 짧은 변 기준이고, 긴 변은 종횡비로 늘린다(595-600).
- 스텝 순서(770-829): curl → vorticity(속도에 힘 추가) → divergence → pressure clear(×0.1 웜스타트) → pressure Jacobi N회 → gradient subtract → 속도 자기 이류(advect) → dye 이류.
- 감쇠: 속도는 `2/momentum`, dye는 `3.5/trail`.
- 블룸: 256 해상도 4단, threshold 0.3, soft knee 0.7(71-74, 836-863).
- 포맷: RGBA16F, RG16F, R16F를 HALF_FLOAT로 쓴다. 렌더 가능 여부를 4×4 테스트로 확인하고, 안 되면 상위 포맷으로 폴백한다(393-406).
- 패스 수 [inf]: 시뮬 약 8 + N(압력)이고, 블룸 약 10, 디스플레이 1을 더한다.

**LiquidEther** (서브에이전트 보고, 일부 줄 직접 확인)
- 스텝당 순서:
  - 스트로크마다 splat 1회. 이전 점에서 현재 점까지 가우시안 캡슐로 찍는다(100-109).
  - 점성: `ceil(viscosity×4)`회의 명시적 4이웃 평활화(564-571). 암시적 확산이 아니라 블러다.
  - divergence
  - **압력 Jacobi 32회**(`PRESSURE_STEPS`, 74/576 직접 확인). 압력을 지우지 않으므로 프레임 간 웜스타트가 된다. 스텐실 간격은 2텍셀이다(158).
  - project
  - 마지막으로 **MacCormack/BFECC식 이류**. 4이웃 min/max 리미터를 쓰고(192-201), persistence 계수를 곱한다.
- 디스플레이: dye 필드가 없다. 속도 크기를 256×1 선형화 팔레트 LUT와 tanh 니로 칠한다(236, 271-292). 속도장은 4탭 B-spline 바이큐빅으로 업샘플한다(213-232).
- 해상도(512-517 직접 확인): `resolution×0.5`를 기준으로 하고, `MAX_CELLS` 14만으로 √ 캡, 축당 16..1024로 클램프한다. 캔버스는 `min(dpr, maxRatio, √(2.4e6/면적))`이다.
- 포맷: RG16F 속도, R16F 발산/압력. `EXT_color_buffer_(half_)float`가 없으면 포기한다(405).
- 경계: `bounceEdges`일 때 벽 반사와 압력 클램프를 쓰고, 열린 경계면 1.5텍셀 밖에서 페이드한다(136-150, 186-189).
- 입력: 포인터 속도는 Δ/dt를 ±6000으로 클램프한다(634). 클릭은 방향성 "puff"를 큐에 넣고 프레임당 1개씩 방출한다(750-773).
- 기타: 인트로는 1.4초 나선 스트로크다(617-626). dt는 1/30으로 클램프한다. 에너지가 0.002 아래면 수면에 들어간다(692-694).

**MicroSlats**(ogl): 96셀 그리드에서 curl, vorticity, divergence, 압력 ×0.8 웜스타트, Jacobi 16회, project, 이류를 돌린다. 입력 후 `fluidUntil` 마감까지만 시뮬하고 지운다(864-870). 상시 시뮬레이션을 피하는 좋은 패턴이다.

**정리:**
- 시뮬 버퍼는 표시 해상도의 1/4~1/8이다(64-140 셀/짧은 변, 또는 ≤14만 셀). 바이큐빅이나 선형 업샘플로 가린다.
- Jacobi는 10-32회이고, 웜스타트로 수렴을 보충한다.
- half-float 렌더 타깃은 필수다.
- 유체는 "입력 후 N초만" 또는 "에너지 임계 이하면 수면"으로 돌려야 배경으로 쓸 수 있다.

---

## 4. 도형과 마스크를 셰이더에 넣는 법

| 방법 | 사례 | 비용 | 품질 |
|---|---|---|---|
| **해석적 SDF**(원, 링/호, 캡슐, 둥근 사각, 피라미드, 렌즈 = 두 구의 교집합) | MagicRings, FluidGlass, Paper pulsing-border, 파티클 모양 전반 | 0(수식). 3D SDF 마칭은 스텝 수에 비례 | 무한 해상도. `fwidth` AA |
| **CPU Poisson 엣지 그라디언트**(로고/SVG) | Paper liquid-metal, gem-smoke, RB MetallicPaint | 일회성. 512px 작업 해상도에서 적-흑 SOR 40회 | 내부에서 매끈하게 부풀어 오르는 "높이". 줄무늬가 윤곽을 따라 휜다 |
| **CPU 다단 박스 블러**(적분 영상) | Paper heatmap | 일회성. 1000px 캔버스, 반경 3종 × 1-3패스 | 안팎으로 번지는 글로우 채널 |
| **Canvas2D 래스터 → 텍스처**(텍스트, 글리프, 미디어) | FluidGlass 텍스트/이미지/비디오 배경(883-915, 963, 1212), GradientASCII/LetterGlitch/NeonGlyphs 글리프 아틀라스, ShapeWaves 텍스트 마스크 | 업로드 1회, 비디오면 매 프레임 | 밉맵과 `textureGrad`로 축소 AA |
| **CPU 거리 기반 지연값**(픽셀 그리드) | PixelCard(Canvas2D) | O(N) | 셀마다 원점 거리/최대거리로 reveal 지연. 파문처럼 퍼지는 등장 |

### 4.1 MagicRings (서브에이전트 보고)
- 텍스처 없이 순수 수식으로 그린다. 슬롯은 최대 15개(링 12 + 버스트 3)다. 슬롯마다 반경, 수명, 테이퍼, 각도 컷을 갖는다.
- 글로우 패스는 **1/2 해상도**다(644-645).
  - 틸트 호모그래피로 링 평면에 역투영한다(200-201). 환형 경계로 조기 종료한다(204).
  - 링 거리는 `|r-R|`이다. 빠른 atan 근사로 호 파라미터를 구하고(162-167), 혜성 테이퍼 `exp(-g·a³)`와 이중 지수 헤일로를 준다.
  - 채널별 반경 오프셋으로 분광(프리즘) 효과를 낸다(225-227).
- 선명한 선은 별도의 인스턴스 스트립(128 세그먼트)으로 그린다. 정점 셰이더가 픽셀 단위로 폭을 넓히고, 프래그먼트가 미분으로 AA한다.
- 정리하면 **흐릿한 글로우는 저해상도 SDF로, 선명한 선은 지오메트리로 나눈다.**

### 4.2 FluidGlass (`RB/Components/FluidGlass/FluidGlass.tsx`)
- 도형 7종(lens/blob/cube/pill/torus/prism/diamond)은 SDF 문자열이다(91, 157-).
- 레이마칭 최대 96스텝이다. 바운딩 구 교차로 시작점과 끝점을 정한다(400-410).
- 내부 굴절: 3바운스 × 64스텝(437-452).
- 분산: R/B를 IOR±spread로 따로 굴절시킨다(496-497).
- 프로스트: 콘텐츠 9탭(290-300).
- 그림자: 160² 셰도맵을 28스텝으로 만든다(90, 326-348).
- 배경 콘텐츠: Canvas2D 텍스트, 이미지, 비디오 텍스처에 밉을 쓴다.
- 해상도: `PIXEL_BUDGET` 5e6(89, 981-983).
- 정리하면 **굴절 유리는 "배경을 텍스처로 받고 UV를 굴절 방향으로 밀기"이고, 비용은 SDF 마칭에서 나온다.**
- Paper fluted-glass와 lens-distortion은 같은 효과를 **2D UV 변형만으로** 만든다. 줄무늬별 굴절 형태 함수, 한 방향 블러, 색 레이어 분산을 쓴다. 3D 마칭이 없어 훨씬 싸다.

### 4.3 MetallicPaint (`RB/Animations/MetallicPaint/MetallicPaint.tsx`)
- 상수가 `WORKING_SIZE=512`, `MAX_SIDE=2048`이다(63-64). `preparePoisson`과 `solvePoisson`은 async이고 40회 반복한다(409-467).
- 색 변화 함수(147-160)와 `blurEdge3x3`(174)는 Paper liquid-metal과 구조가 같다. **사실상 Paper liquid metal의 포팅이다** [inf: 이름과 상수까지 일치].
- SVG는 `MAX_SIDE`에 맞춰 래스터화한다(327-342).

### 4.4 Poisson 전처리 세부 (Paper `liquid-metal.ts:374-620`)
1. 이미지를 로드한다. SVG면 4096까지 키워 고해상도로 그린다.
2. 짧은 변이 512가 되도록 축소한 캔버스에서 알파로 마스크를 만들고, 경계와 내부 픽셀을 분리한다.
3. 희소 이웃 인덱스를 만든다.
4. 적-흑 SOR(ω 1.8-1.95)로 40회 반복한다(704-797).
5. 최대값으로 정규화해 R=1-u로 둔다.
6. 원래 해상도로 `imageSmoothingQuality='high'` 업스케일한다.
7. **원본 해상도의 알파를 다시 입힌다.** 경계는 원본처럼 선명하게, 내부 그라디언트는 부드럽게 만들기 위해서다.

트레이드오프:
- Poisson 해는 "거리장"보다 매끈하고, 오목한 부분에서도 부드럽다. 하지만 CPU 시간이 든다. 512² 기준 수십 ms로 추정한다 [inf].
- JFA(GPU 점프 플러딩) 거리장은 빠르지만 능선(medial axis)이 생긴다. 이번 소스 어디에서도 쓰지 않는다.
- 블러 기반(heatmap)은 가장 싸지만 내부가 평평하다.

---

## 5. ShaderGradient

### 5.1 모델
- three.js(R3F) **3D 메시**에 `MeshPhysicalMaterial`을 쓰고 `onBeforeCompile`로 셰이더를 통째 교체한다(`SG/ShaderGradient/Mesh/Materials.tsx:40-62`). metalness는 0.2, roughness는 `1-reflection`, DoubleSide다.
- 지오메트리(`SG/ShaderGradient/Mesh/Geometry.tsx:3-15`, `meshCount=192`):
  - `plane`: 10×10, 세그먼트 **1×192**. x로는 나뉘지 않고 y로만 나뉜 리본이다.
  - `sphere`: icosahedron detail 64
  - `waterPlane`: 192×192
- 정점 변위(`SG/shaders/defaults/plane/vertex.glsl:168-218`):
  - `pos = position + normal × 0.75·cnoise(0.43·position·density + t) × strength × loadingTime`
  - 클래식 3D Perlin `cnoise`를 1회 쓴다.
  - 루프 모드에서는 원 위 4점에서 노이즈를 샘플해 코사인 가중으로 섞는다. 이음매 없는 반복이 된다(174-212).
  - 구는 periodic `pnoise`를 쓴다(`sphere/vertex.glsl:210`).
- **조명용 법선과 viewPosition은 변형 전 값을 쓴다**(233-235). 그래서 조명은 원래 평면/구 기준이고, 굴곡은 색과 실루엣으로만 보인다.
- 색(`plane/fragment.glsl:101-103`): `mix(mix(c1,c2, smoothstep(-3,3,pos.x)), c3, pos.z)`. **변위된 위치를 색 좌표로 쓰는 것이 핵심이다.** 구는 pos.y 기준이다(`sphere/fragment.glsl:101`).
- 조명(`SG/ShaderGradient/Lights/Lights.tsx:9-20`): `lightType='3d'`는 **ambient light 하나**(brightness×π)뿐이다. `env`는 HDR 환경맵(city/dawn 등)을 쓴다. 결국 '3d' 모드의 실제 외관은 "변위 좌표 기반 색 + 카메라 원근 + 회전"이다.
- "grain": `grain!=='off'`이면 EffectComposer에 **HalftonePass**를 붙인다(radius 2, scatter 1, R/G/B 스크린 각도 15°/30°/45°, `SG/ShaderGradient/PostProcessing/PostProcessing.tsx`). 이름은 그레인이지만 실제로는 아주 작은 흩뿌린 하프톤 점이다.
- 기타: `pixelDensity`(기본 1)가 DPR 역할을 하고, 바뀌면 캔버스를 다시 만든다(`SG/ShaderGradientCanvas.tsx:37,63`).

### 5.2 프리셋 (`SG/presets.ts`)
프리셋마다 카메라(거리, 극각), 회전 Z, 타입, 노이즈 density/strength, 3색, grain 여부를 묶는다.

| 프리셋 | type | density/strength | 색 | grain |
|---|---|---|---|---|
| halo | plane | 1.3 / 4 | #ff5005, #dbba95, #d0bce1 | on |
| pensive | sphere | 0.8 / 0.4 | 보라 계열 | on |
| mint | waterPlane | 1.2 / 3.4 | #94ffd1, #6bf5ff, #fff | off |
| interstella | sphere | 0.8 / 0.3 | 근접 카메라 0.5, env 조명 | on |
| nightyNight | waterPlane | 1.5 / 1.5 | 어두운 보라 | on |
| sunset | sphere | | 주황, 하늘, 금 | off |
| universe, mandarin, cottonCandy | waterPlane | | | off |

### 5.3 2D 풀스크린 셰이더로 재현할 수 있는 범위 [inf]
- **plane(리본):** 세그먼트가 y로만 나뉘므로 변위는 사실상 y와 t의 1D 노이즈다. 2D에서는 다음 순서로 거의 같게 만들 수 있다.
  1. 화면 UV를 회전/원근 변환한다. 호모그래피 또는 `y' = y/(1+k·y)`를 쓴다.
  2. `h = noise(y'·density + t)`로 높이를 구한다.
  3. 색은 `mix(mix(c1,c2,smoothstep(x')), c3, h)`로 정한다.
  4. 가짜 음영은 `dh/dy`로 만든다.
  5. 미세 하프톤 또는 그레인을 얹는다.

  원근 때문에 접힌 부분이 겹치는 것(자기 가림)만 재현하기 어렵다.
- **waterPlane:** 2D 노이즈 높이장 h(x,y,t)를 비스듬한 카메라로 본 것이다. 높이장 레이마칭(GradientWaves처럼 56-120스텝)이 정확하다. 하지만 "변위를 색 좌표로 쓰는" 부분만 흉내 내면, 즉 `color = ramp(x + a·h, h)`이면 단일 패스 노이즈 2-3회로 충분히 비슷하다.
- **sphere:** 원 SDF 안에서 구면 좌표로 노이즈를 매핑하고, 실루엣을 노이즈로 흔들고, 같은 색 공식을 쓴다. 해석적 구 교차를 하므로 마칭은 필요 없다(Orb와 같은 접근).
- **결론:** ShaderGradient의 "3D 그라디언트" 미감은 **변위 기반 색 좌표 + 원근 + 하프톤 그레인** 세 요소다. 메시와 three.js 없이 단일 패스 저비용 블록으로 만들 수 있다.

---

## 6. 반복해서 나오는 "극적인 룩" 15가지의 분해

표기는 **생성기 → 워프 → 색 매핑 → 후처리 → 인터랙션**이다.

1. **메시 그라디언트 블롭**(Paper mesh-gradient, RB Grainient)
   - 생성기: 움직이는 색점 N개의 역거리 가중(pow 3.5)
   - 워프: 중심 가중 sin 워프 2회 + 반경 비례 swirl
   - 색: 점 색 가중 평균(Grainient는 OKLab)
   - 후처리: 흑백 그레인 오버레이
   - 인터랙션: 포인터 stir 링버퍼(Grainient)
2. **그레인 그라디언트**(Paper grain-gradient)
   - 생성기: 도형 필드(wave/ripple/blob/sphere…)
   - 워프: 텍스처 value-noise fbm 3옥타브로 경계 흔들기
   - 색: 계단 램프 + `fwidth` AA
   - 후처리: 화면 공간 노이즈 그레인을 shape에 더하기
3. **오로라 커튼**(RB Aurora, SoftAurora)
   - 생성기: x축 1D simplex 리본(hem 높이)
   - 워프: 저주파 simplex로 x를 흔들기
   - 색: OKLCH 램프(u 좌표 + 시간)
   - 합성: 레이어 screen 합성, smootherstep 수직 몸통
   - 후처리: 디더
   - 인터랙션: 포인터 근처 가우시안 "reach"로 hem 끌어올리기 + reveal
4. **신의 빛줄기 / 광선**(Paper god-rays, RB LightRays, SideRays)
   - 생성기: 극좌표 각도 노이즈 또는 각도 사인 × 반경 방향으로 흐르는 노이즈
   - 색: 색별 alpha-over와 additive 사이를 보간
   - 추가: 중앙 글로우
   - 후처리: 미약 기여 조기 종료
   - 인터랙션: 광원 위치가 포인터를 따라감, 커서 그림자 원뿔
5. **실크 / 리퀴드 크롬**(RB Silk, LiquidChrome, Iridescence)
   - 생성기: 반복 삼각 워프 N회(detail)
   - 법선: 유한차분 3회 또는 해석 자코비안
   - 셰이딩: Blinn + Schlick Fresnel + 스튜디오 램프 환경 → ACES
   - 후처리: 1/4 해상도 필드 + 밉 블룸
   - 인터랙션: 파동 방정식 그리드 또는 클릭 파동
6. **볼류메트릭 플라즈마 / 빛 기둥**(RB Plasma, LightPillar, Prism, PrismaticBurst)
   - 생성기: 고정 스텝(44-100) 밀도 누적 마칭, 꼬인 셸이나 cos 워프 기둥
   - 색: `x/(1+x)` 또는 tanh 톤맵, 색상 회전
   - 후처리: 0.35-0.75 해상도 + 바이큐빅 업스케일 + 밉 블룸
   - 품질: FPS 거버너
7. **메타볼 / 구 덩어리**(Paper metaballs, RB Ferrofluid의 축소판)
   - 생성기: 커널 합 `Σ(1-d)^p`
   - 형태: `fwidth` 임계
   - 색: 커널 가중 평균
   - 인터랙션: 포인터를 공 하나로 추가 [inf]
8. **리퀴드 메탈 로고**(Paper liquid-metal, RB MetallicPaint)
   - 생성기: CPU Poisson 엣지 그라디언트 텍스처
   - 패턴: 엣지 + UV + 시간 → 줄무늬 위상, 노이즈 왜곡
   - 색: 반복 색 띠 + R/B 위상 시프트(분산) + color-burn 틴트
   - 후처리: 디더
9. **레트로 디더 / 픽셀**(Paper dithering, RB Dither, PixelBlast)
   - 생성기: 셀 해상도 fbm 또는 도메인 워프 필드(저해상도 패스)
   - 색: Bayer 2/4/8 임계 → 2색 또는 팔레트 양자화
   - 후처리: 픽셀 크기 그리드는 `gl_FragCoord` 기준
   - 인터랙션: 트레일 링버퍼 또는 셀 해상도 피드백
10. **ASCII / 글리프 터미널**(RB GradientASCII, FaultyTerminal, LetterGlitch, NeonGlyphs)
    - 생성기: 셀 그리드 필드(fbm)
    - 매핑: 휘도 → 글리프 인덱스 → Canvas2D 아틀라스(`textureGrad`)
    - 후처리: 1/4 해상도 헤일로 블러, CRT 스캔라인, 색수차
    - 인터랙션: 클릭 tear/degauss 링버퍼
11. **유체 잉크 커서**(SplashCursor, LiquidEther)
    - 생성기: 안정 유체(저해상도 sim) + dye 또는 속도 → LUT
    - 후처리: 256 해상도 블룸
    - 인터랙션: 포인터 속도 splat, 클릭 puff, 유휴 Lissajous
12. **별밭 / 워프 드라이브**(RB Galaxy, Hyperspeed)
    - 생성기: 해시 셀(3×3 이웃) × 레이어 시차
    - 추가: 반짝임 sin(hash), 은하 회전 워프
    - 인터랙션: 마우스 반발, 인트로 워프 부스트
13. **유리 / 굴절**(RB FluidGlass, Paper fluted-glass, lens-distortion)
    - 생성기: 배경 콘텐츠 텍스처
    - 워프: SDF 레이마치 굴절(3D) 또는 줄무늬별 굴절 형태 함수(2D)
    - 추가: R/G/B 분산, 프로스트 다중 탭
    - 후처리: 하이라이트 스트로크
    - 인터랙션: 포인터를 따라다니는 렌즈
14. **하프톤 / 인쇄**(Paper halftone-dots/cmyk, ShaderGradient grain)
    - 생성기: 회전한 셀 그리드
    - 매핑: 셀 중심 휘도 → 점 반경, CMYK 채널별 스크린 각도
    - AA: `fwidth`
    - 추가: 그레인으로 점 흔들기
15. **3D 물결 그라디언트**(ShaderGradient, 2D 근사는 §5.3)
    - 생성기: 1D/2D Perlin 높이장
    - 원근: 호모그래피
    - 색: 변위 좌표로 3색 mix
    - 셰이딩: 가짜 음영(dh)
    - 후처리: 미세 하프톤
16. (보너스) **네온 선 다발**(RB FloatingLines, WebThreads, LineSpiral, Threads)
    - 생성기: 해석적 곡선 N개(사인/로그극좌표)까지의 거리
    - 색: `1/d`나 `pow` 글로우를 additive로
    - AA: `dFdx`
    - 후처리: 블룸 체인
    - 비용 주의: N×픽셀 비용(WebThreads 24, FloatingLines 72)

---

## 7. 밴딩, 정밀도, 품질

### 7.1 디더와 그레인
- **출력 디더(밴딩 방지).**
  - Paper `colorBandingFix`: ±0.5/256 sin 해시, 12개 셰이더
  - RB: ±0.5/255 hash(`Aurora:189`) 또는 IGN(Interleaved Gradient Noise: LiquidEther:248, Balatro:176)

  어두운 그라디언트에서 8비트 계단을 없애는 거의 공짜 처리다.
- **조건부 디더.** DarkVeil은 float 렌더 타깃이 없을 때만 디더한다(428). 중간 버퍼가 8비트일 때 생기는 밴딩이 주 원인이라는 판단이다.
- **그레인(미감).**
  - Paper `grainOverlay`: value noise를 두 각도로 섞고 pow로 대비를 준다(`mesh-gradient.ts:142-154`)
  - Paper `grainMixer`: 그레인으로 형태 경계 자체를 흔든다
  - grain-gradient의 화면 공간 그레인

  RB GradientASCII는 그레인 시드를 24Hz로 바꿔 필름 느낌을 낸다. 디더와 그레인은 목적이 다르므로 **둘 다 따로 둔다**.
- **중간 버퍼 인코딩.** RGBA8로 HDR을 저장할 때 쓰는 기법:
  - `x/(1+x)` 압축(Plasma:104)
  - `1-exp` 패킹(MagicRings:245/272)
  - ×0.25 스케일(Lightfall:478)
  - 16비트 값을 RG8에 쪼개 넣기(Dither:203, PixelBlast:223)

### 7.2 정밀도
- Paper는 mediump을 기본으로 하되, 기기 mediump가 23비트 미만이면 런타임에 highp로 승격한다(`P/shader-mount.ts:655-664`). 저정밀 기기에서 큰 UV와 시간 값이 깨지는 문제를 막는다.
- RB는 62/68이 `precision highp float` 고정이다(Aurora:60-61은 int도 highp). mediump는 0개다.
- 시간 정밀도: Paper `u_time`은 초 단위 float이고 계속 증가한다. 오래 열어 둔 탭에서 sin(t·큰 상수)가 계단지는 문제 [inf]는 두 라이브러리 모두 별도 처리가 없다. 루프 주기로 감는 것은 ShaderGradient의 `uLoop`뿐이다.
- [inf] 텍스처 기반 난수(Paper 노이즈 텍스처)는 해시의 sin 정밀도 문제(`fract(sin(x)*43758)`가 mediump에서 깨짐)를 피하는 효과도 있다.

### 7.3 sRGB와 linear
- **Paper:** 색을 sRGB 값 그대로 보간하고 블렌드한다(mesh-gradient IDW, god-rays 누적). `declareOklchTransforms`(sRGB↔linear은 pow 2.2 근사, OKLab, OKLCH, 색상 최단 경로 보간)를 정의하지만(`P/shader-color-spaces.ts:8-89`) 셰이더도 index도 가져다 쓰지 않는다(grep 0건). 출력은 premultiplied alpha다.
- **RB:**
  - Aurora: CPU에서 CSS 색을 OKLCH로 바꾸고, 색상을 unwrap해 최단 경로로 만든다(203-227). GPU에서 OKLab → linear → 정확한 sRGB 곡선으로 인코딩한다(112-139).
  - Grainient: OKLab에서 보간하고, 대비와 채도를 OKLab 공간에서 조절한다(210-222).
  - LiquidEther, MagicRings: 정확한 sRGB→linear 변환으로 팔레트를 선형화한 뒤 계산한다.
  - Beams: ACES 후 sRGB.
  - Lightfall: 제곱 근사.
- **ShaderGradient:** three.js 파이프라인의 `encodings_fragment`, `tonemapping_fragment`, `dithering_fragment`를 그대로 쓴다(`plane/fragment.glsl:162-166`).
- **결론:** 그라디언트 색 보간은 OKLab, 빛의 덧셈(글로우, 블룸, 누적)은 linear, 출력은 sRGB 인코딩 + 디더가 가장 정석이다. RB 일부만 이를 지킨다.

---

## 8. Pottery 엔진에 주는 시사점

### 8.1 설계 규칙 (구체)

**런타임**
1. **기본은 "전체 화면 삼각형 1개 + 프로그램 1개 + draw 1회"다.** 다중 패스는 두 형태만 허용한다:
   - 저해상도 필드 → 전체 해상도 합성(2패스)
   - opt-in 시뮬레이션

   블룸은 "필드 텍스처 `generateMipmap` + 합성에서 LOD 2-5 샘플"을 기본으로 한다(Silk, DarkVeil, Beams, LightPillar). 별도 블러 체인은 opt-in이다.
2. **해상도 예산.**
   - 캔버스 픽셀 = `min(dpr, 2)` × CSS. 총 픽셀 > `PIXEL_BUDGET`(기본 2.4e6)이면 √로 축소한다. 긴 변 상한은 2400이다.
   - Paper식 `minPixelRatio`(1x 화면 2배 렌더)는 배경에는 과하므로 쓰지 않는다 [inf].
   - 비용 등급이 high인 효과(`shader_cost_probe.md` 기준)는 필드를 0.5배로 그리고 선형 또는 B-spline 바이큐빅으로 업스케일한다. 그레인과 디더는 전체 해상도 합성 단계에서 얹는다.
3. **루프는 필요할 때만 돈다.**
   - `speed=0`이면 rAF를 아예 돌리지 않는다. prop이 바뀔 때만 1회 렌더한다(Paper).
   - IO(약 200px 앞 rootMargin으로 미리 컴파일)와 `visibilitychange`로 일시정지한다.
   - 시뮬과 인터랙션 효과는 "에너지 < ε면 수면, 입력이 오면 wake"로 동작한다.
4. **결정적 정지 프레임.** 모든 효과는 `frame`(ms)과 `seed`를 받는다. 같은 입력이면 같은 픽셀이 나와야 한다. 효과마다 `firstFrameOffset`을 정의해 frame 0이 보기 좋게 한다. 이 정지 프레임을 다음에 쓴다:
   - reduced-motion 표시
   - SSR/no-JS 포스터
   - 에이전트 스크린샷 평가
   - 컨텍스트 손실 시 폴백
5. **reduced-motion이면 시계를 멈춘 정지 프레임을 보여 준다.** "0.3배속"은 쓰지 않는다 [판단: 디자인 시스템이라면 정지가 기본이 맞다]. 인트로 reveal은 즉시 1로, 포인터 반응은 끈다.
6. **유니폼은 위치를 한 번 조회하고 값을 캐시해 diff로 올린다**(Paper, OGL). 프레임마다 올리는 것은 `u_time`과 스무딩된 포인터뿐이다. RB처럼 매 프레임 전체를 업로드하지 않는다.
7. **컨텍스트 손실을 반드시 처리한다.** `webglcontextlost`에서 `preventDefault`를 하고, `restored`에서 GL 객체를 전부 재생성한다(RB의 generation 카운터 패턴). Paper의 공백을 메운다. 복구 전까지는 정지 프레임 포스터(CSS 배경)를 보인다.
8. **정밀도.** 기본은 `highp`다. 가능하면 시간 값을 효과별 주기로 `mod`해 큰 수 정밀도 손실을 막는다. 기기 mediump 검사 후 승격(Paper)은 mediump로 쓰는 경우의 안전장치로만 둔다.
9. **셰이더 컴파일.** `KHR_parallel_shader_compile`로 비동기 컴파일한다. 기능 플래그는 `#define` 조합으로 만들고 지연 컴파일한다(Galaxy, MagicRings). 같은 소스의 프로그램은 캐시해 공유한다.
10. **포인터.**
    - window에 passive 리스너를 단다.
    - 지수 감쇠 `1-exp(-dt/τ)`를 쓰고, dt를 [0.5ms, 50ms]로 클램프한다.
    - 물리적인 반응이 필요하면 임계 감쇠 스프링을 120Hz 고정 서브스텝으로 적분한다.
    - 트레일은 유니폼 링버퍼 ≤16점에 캡슐 보간을 쓴다. 클릭과 리플은 vec4 슬롯 ≤8개다.
    - 피드백 텍스처(128² RGBA16F, dt 기반 감쇠 `exp(-dt/τ)`)는 opt-in이다.
    - 터치에서 `pointerup`이면 해제한다.
11. **유체 / 시뮬레이션(opt-in, 등급 high).**
    - sim ≤ 14만 셀(짧은 변 64-128), Jacobi 16-20회 + 웜스타트
    - half-float 렌더 타깃을 확인하고, 실패하면 정적 폴백한다.
    - "입력 후 N초만 활성"(MicroSlats)을 쓴다.
    - 유휴 데모는 기본 off다.
12. **적응 품질.** 프레임 시간 거버너를 쓴다. 1/40초 초과 프레임이 20번이면 해상도 ×0.85(최소 0.5), 1/55초 미만이 180번이면 ×1.1로 회복한다(LightPillar, PrismaticBurst). 모든 등급 high 효과에 기본 탑재한다.
13. **네트워크와 외부 자원 금지.** 런타임 CDN fetch, 웹캠, 외부 모델을 쓰지 않는다(GridScan 반례). 노이즈 텍스처가 필요하면 128² PNG를 인라인하거나 첫 실행 때 절차적으로 생성한다.

**색과 품질**
14. **색 입력은 CSS 문자열(디자인 토큰)이다.**
    - CPU에서 OKLab/OKLCH로 바꾸고 색상을 unwrap해 유니폼으로 넘긴다.
    - 셰이더에서 OKLab으로 보간한 뒤 linear를 거쳐 sRGB로 인코딩한다.
    - 글로우와 누적은 linear에서 더한다.
    - CSS 색 파싱은 1×1 Canvas2D probe에 캐시를 붙여 쓴다. 테마 토큰이 `oklch()`여도 동작한다.
15. **출력은 premultiplied alpha이고, 마지막 줄은 항상 ±0.5/255 디더다.** 그레인(미감)은 별도 파라미터 `grain`(0-1)으로 둔다.
16. **lightMode / 테마 대응.** "어두운 배경에 빛" 효과는 밝은 테마에서 "종이 위 잉크"로 바꾼다. 색은 tint, 알파는 coverage로 출력하는 분기를 둔다(RB Aurora 191-197 방식). Pottery 테마 토큰의 다크/라이트에 자동으로 연결한다.
17. **인트로 reveal 유니폼.** `u_reveal`(0→1, ease-out-cubic, 기본 1.2-2.4초)을 모든 효과의 표준 유니폼으로 둔다. 효과마다 높이, 알파, 반경 중 어디에 곱할지 정한다. 스크롤 진행도도 같은 슬롯 형식으로 넘긴다 [inf: 스크롤 연동은 `interaction_scroll_testing.md`와 맞춘다].
18. **AA는 `fwidth`/`dFdx`로 한다.** MSAA는 끈다(`antialias:false`). 선, 점, 경계는 전부 미분 기반 smoothstep으로 그린다.
19. **에이전트용 파라미터 문서화.** Paper처럼 유니폼마다 "(min, max, recommended range)"와 "needs X > 0" 의존 관계를 주석으로 적는다. 에이전트가 의미 없는 조합을 고르지 않게 하기 위해서다. 프리셋은 이미지 같은 입력을 뺀 파라미터 묶음으로 둔다(`ImageShaderPreset`, `P/shader-mount.ts:744-754`).

### 8.2 최소 빌딩 블록 목록 (제안)

**JS 런타임 (모두 필수)**

| 모듈 | 책임 |
|---|---|
| `mount` | 캔버스 주입(absolute inset 0, z -1, radius 상속), WebGL2 컨텍스트(alpha + premultiplied, AA/depth/stencil 끔), 큰 삼각형 VAO, 프로그램 캐시 |
| `sizing` | RO(`devicePixelContentBoxSize` 우선) + visualViewport, DPR 캡, `PIXEL_BUDGET`/긴 변 상한, fit(none/contain/cover) 좌표 유니폼 |
| `clock` | speed/frame/seed/paused, IO(rootMargin) + visibility, reduced-motion 정지, dt 클램프, 수면/wake |
| `uniforms` | 위치 캐시, 값 diff 업로드, 배열 평탄화, 색 문자열 → OKLab(probe 캐시) |
| `textures` | 이미지/캔버스 업로드(밉 옵션, aspect 유니폼), 128² 노이즈 텍스처, 렌더 타깃(half-float 판정과 RGBA8 인코딩 폴백), ping-pong |
| `pointer` | 지수 감쇠, 스프링(서브스텝), 링버퍼 트레일 ≤16, 클릭 슬롯 ≤8, 진입/이탈 reach |
| `governor` | 프레임 시간 기반 해상도 스케일 |
| `context` | lost/restored 재생성, 포스터 폴백 |
| `preprocess`(opt-in) | 이미지/SVG → 마스크 → Poisson SOR(512, 40회) 또는 다단 박스 블러 → 채널 패킹 PNG, 결과 캐시 |

**GLSL 청크**
- **좌표:** fit/cover UV, rotate2, 극좌표, 틸트 호모그래피(평면 원근), 종횡비 보정
- **난수와 노이즈:**
  - hash11/21/22, IGN
  - value noise(ALU / 텍스처), simplex 2D, Perlin 3D(선택)
  - fbm(옥타브 상수 ≤5, 옥타브마다 회전)
  - 도메인 워프(1단/2단)
  - 보로노이 3×3
- **패턴 생성기:**
  - IDW 색점(메시 그라디언트)
  - 사인 리본 / 커튼
  - 극좌표 광선
  - 메타볼 커널
  - 반복 삼각 워프(detail)
  - 해시 셀 별밭(3×3 이웃)
  - 해석적 곡선 거리 + 글로우
- **SDF와 AA:**
  - circle, ring/arc, box, rounded box, capsule, smin
  - `fwidth` smoothstep 헬퍼
  - 점 사이 캡슐 보간(트레일)
- **색:**
  - OKLab ↔ linear ↔ sRGB(정확한 곡선)
  - 다중 정지점 램프(≤8, 계단 옵션)
  - 코사인 팔레트
  - 색상 회전
  - 블렌드: premultiplied over, add, screen, 이 사이를 보간하는 "bloom" 파라미터(Paper god-rays 방식)
- **톤과 마무리:**
  - 톤맵 3종: `x/(1+x)`, tanh, ACES 근사
  - 출력 디더
  - 그레인 오버레이
  - Bayer 2/4/8
  - 하프톤 셀
  - 비네트, 에지 페이드
  - `u_reveal` 적용 헬퍼
- **합성(2패스용):** LOD 다중 샘플 밉 블룸, 4탭 B-spline 바이큐빅 업샘플, RGBA8 HDR 인코딩(`x/(1+x)`)

**효과 등급 (기본 정책) [inf]**

| 등급 | 정의 | 예 | 정책 |
|---|---|---|---|
| T0 | 정적(speed 0) | 그라디언트, 하프톤, 종이 | 렌더 1회 |
| T1 | 단일 패스, 노이즈 ≤12회 또는 루프 ≤24 | 오로라, 메시 그라디언트, 광선, 메타볼, 별밭 | 기본 허용 |
| T2 | 저해상도 필드 + 합성 | 도메인 워프, 볼류메트릭, 실크 블룸, 디더/ASCII | 0.5배 필드 + 거버너 필수 |
| T3 | 시뮬레이션 / 인스턴싱 / 3D 마칭 | 유체, 파동, 유리 굴절 | 명시적 opt-in, 모바일 폴백 필수 |

Pottery 에이전트가 고르는 기본 팔레트는 T0-T2로 제한한다. §6의 15가지 룩 중 1-10, 12, 14-16은 T1-T2 블록 조합으로 만들 수 있다.
