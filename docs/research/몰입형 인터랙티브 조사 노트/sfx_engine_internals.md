# shaders.com 엔진 내부 구조 조사 (2026-12-10)

대상: npm `shaders` 5.0.1(MIT) 소스 클론. 채택하지 않고 방법만 배운다. 경로 약어는 `core/` = `packages/core/src/`, `kit/` = `core/gpu/kit/`, `std/` = `core/std/`이다. 줄 번호는 클론 기준이다. 추론은 [inf]로 표시한다. 이미 알려진 것(레이어 모델, 공통 props, 동적 props, prop 스키마, TypeGPU 런타임 코드 생성, 번들 크기)은 반복하지 않는다.

한 줄 요약: **레이어 트리 전체를 하나의 식(Expr) 트리로 접어서 최종 프래그먼트 셰이더 하나로 만든다.** 텍스처로 렌더(RTT)하는 경우는 "이웃 픽셀을 읽어야 할 때"와 "좌표계를 바꿔 다시 샘플해야 할 때"뿐이다. 성능은 대부분 이 접기에서 나오고, 나머지는 CPU 호이스팅, 구조 해시 기반 파이프라인 캐시, 모바일 빌드 타임 분기, 오프스크린 1fps에서 나온다.

---

## 1. 합성과 패스

### 1.1 레이어 트리 → 패스
- `composeNodeTree`가 레지스트리를 걸으며 `KitExpr` 트리를 만들고 RTT 경계를 기록한다. 결과물 `CompositionIR` = compute 단계 목록 + RTT 패스(잎→뿌리 순서) + 최종 패스 1개(톤매핑 + sRGB OETF 꼬리) (`core/gpu/composer.ts:1-20`, IR 정의 `:212-248`).
- 블렌드는 하드웨어 블렌딩이 아니라 **셰이더 안의 함수 호출 접기**다. 형제 루프 `composeSiblings`(`composer.ts:1120-1180`)가 `composed = blendModes[mode](composed, child, opacity)`를 누적한다(`:137-146`, `:1175-1178`). 마스크도 `maskFunctions[type](target, mask)` 호출이다(`:143-146`).
- RTT 경계는 단 하나의 함수 `convertToTexture(expr)`가 만든다. 키 `rtt_N`을 발급하고, 그 식을 별도 패스의 루트로 등록한다(`composer.ts:522-527`). 직렬화할 때 각 패스 본문에서 `tex.$.<key>` 문자열을 정규식으로 찾아, **그 패스가 실제로 읽는 텍스처만** 바인드 그룹에 넣는다. 자기 출력은 절대 바인드하지 않으므로 읽기/쓰기 충돌이 구조적으로 생기지 않는다(`composer.ts:1652-1700`, `passManager.ts:1-10`).
- 프레임 실행 순서: 드라이버/시간 → 합성 확보 → `onBeforeRender` 콜백 → 유니폼 flush → compute 디스패치 → compute 중 쓴 유니폼 재-flush → RTT 패스들 → 최종 패스. RTT와 최종 패스는 **커맨드 인코더 하나, submit 한 번**으로 묶는다(`passManager.ts:424-455`, `gpu/index.ts:2895-2990`).

### 1.2 한 패스로 합쳐지는 경우 vs RTT로 빠지는 경우
한 패스(인라인)로 합쳐지는 것:
- 생성기(generator)와 shape는 항상 인라인 식이다. 형제 생성기 N개를 블렌드 모드와 opacity로 쌓아도 패스는 1개다.
- **pointwise 필터**(색 보정, FilmGrain, 전환 효과 13종 대부분)는 자식 색을 인라인 식으로 받는다. `convertToTexture`도 unpremultiply도 없다(`gpu/scaffolds/pointwiseFilter.ts:7-27`, `std/types.ts:66-81`). 예: RippleWipe/NoiseDissolve는 `species: 'pointwise'` + `reveal()`(`std/effects/reveal.ts:273-289`), FilmGrain도 pointwise(`shaders/FilmGrain/index.ts:13-14`).
- 마스크 소스는 기본적으로 **같은 셰이더 안에서 다시 계산**된다(`applyMaskIfNeeded`가 `composeNode(maskNodeId)`를 인라인으로 부름, `composer.ts:672-697`). 마스크 레이어가 `visible:false`여도 식으로는 존재한다.
- warp(uvRemap) 연속 구간은 **UV 함수 합성으로 접힌다**(`foldAnalyticRun`, `composer.ts:1253-1262`). 아래 내용이 `acceptsUVContext` 생성기 하나뿐이면 생성기를 접힌 UV에서 바로 평가하므로 RTT가 0개다(`tryComposeViaAnalyticUVRemap`, `:1411-1436`). 아래가 일반 합성물이면 RTT 1개 + 접힌 UV에서 1회 샘플이다. warp N개여도 RTT는 1개다(`tryFoldAnalyticRunComposite`, `:1439-1460`).
- **analytic push-down**: warp가 pointwise 자식 여러 개를 감싸면, RTT 후 재샘플하지 않고 각 자식을 접힌 UV에서 직접 평가한다. 자식별 opacity/블렌드/클립 박스는 pointwise이므로 허용한다. 노드 예산은 24개다(`composer.ts:1264-1300`, `:1393-`, `PUSHDOWN_MAX_NODES` `:1283`). 텍스트와 이미지가 확대돼도 RTT 해상도에 묶이지 않는 품질 이점도 있다.
- 불투명도 1, normal 블렌드인 replace 필터는 `mix(accumulated, child, 1)`을 내보내지 않고 결과만 반환한다. 그러지 않으면 블러 아래 형제들이 최종 패스에서 한 번 더 계산된다(`composer.ts:822-842`, 특히 `:833`).

RTT로 빠지는 조건(이게 비용표다):
1. **gather 필터**(blur, halftone, 왜곡 필터, CursorRipples): 앞서 그린 형제 합성물을 RTT로 만들고 텍스처로 샘플한다(`composer.ts:1146-1148`, `gpu/scaffolds/rttFilter.ts:71`). species는 효과 본문이 `childTexture`를 샘플하는지로 추론한다(`std/types.ts:204-210`).
2. **레이어 transform**(offset/rotation/scale이 기본값이 아닐 때): RTT 후 변환된 UV로 재샘플하고, edges 모드(stretch/transparent/mirror/wrap)를 컴파일 타임 분기로 처리한다(`composer.ts:772-797`).
3. **Group의 boundingBox**(`boxResamplesContent`): RTT 후 박스→내용 UV로 재샘플한다(`:750-767`). 반대로 항등(full-frame) 박스는 아무것도 내보내지 않는다. 그렇지 않으면 RTT 하나가 공짜로 낭비되기 때문이다(`:698-707`).
4. **왜곡된 UV 위의 마스크**: 마스크 식을 RTT로 만든 뒤 왜곡 UV로 샘플한다(`:690-693`).
5. **`map` 드라이버**(`{type:'map', source}`): 소스 레이어를 RTT로 만들고 채널을 추출해 remap한다. (node, prop) 단위로 메모이즈되어 compute 훅과 공유한다(`composer.ts:529-541`, `:644-668`).
6. 셰이더가 직접 호출하는 경우(Glass의 프로스트 블러 입력, compute 입력).
7. **`acceptsUVContext` 생성기의 RTT 폴백 조건**(`core/types.ts:1186-1203`): 부모나 형제에 mask, opacity<1, normal이 아닌 블렌드, 레이어 transform이 있거나, 생성기가 UV 전파 왜곡의 직계 자식이 아니면 RTT 경로로 떨어진다. 실제 판정은 `analyticHasFallbackTriggers`(`composer.ts:1216-1221`: mask / opacity<1 / blend≠normal / transform / bbox)다.
8. compute로 UV맵을 만드는 무거운 왜곡(Surface3D 등 `providesUVContextViaCompute`)은 RTT 대신 UV맵 스토리지 텍스처를 체인(최대 8단)으로 넘긴다(`composer.ts:1524-1593`, `types.ts:1205-1220`).

SKILL.md의 운영 규칙이 이 메커니즘을 그대로 반영한다. "형제로 평평하게 쌓아라, 중첩은 레벨마다 패스를 추가한다", "`opacity={0}` 말고 `visible={false}`"(`skills/shaders/SKILL.md:160-166`). invisible 노드는 합성 루프에서 `continue`로 빠진다(`composer.ts:1124`).

### 1.3 블렌드 모드와 마스크 구현
- 20개 블렌드 함수, 시그니처는 `(base: vec4, overlay: vec4, opacity: f32) -> vec4`다. 모두 공통 **straight-alpha over 꼬리**(`overComposite`)를 공유한다. `normal-oklch`/`normal-oklab`은 해당 색공간에서 합성한다(`kit/blend.ts:1-40`, 목록 `:275-296`). 공개 UI는 18개다.
- 계산은 **선형 RGB, straight alpha**로 한다. 최종 꼬리에서만 tonemap(linear/reinhard/cineon/aces/agx/neutral/hable/unreal, `kit/tonemap.ts:177-185`) → `linearToSrgb` → 필요하면 premultiply한다(`composer.ts:1638-1646`). 캔버스는 premultiplied 모드다(`:276-281` 주석).
- RTT 텍스처 내용은 **premultiplied**다. gather 필터는 premultiplied 공간에서 컨볼루션한 뒤 scaffold가 `unpremultiplyAlpha` 꼬리를 붙인다(`rttFilter.ts:11-21`, `std/types.ts:83-100`, `kit/effects/glass.ts:22-26`).
- 마스크 4종: alpha, alphaInverted, luminance(BT.709), luminanceInverted. 모두 target.a에 곱한다(`kit/mask.ts:1-50`). 순환 마스크는 감지해서 에러 로그를 남긴다(`composer.ts:682-685`).
- boundingBox 클립은 반 디바이스 픽셀 폭의 AA 램프를 쓰는 사각/라운드 클립 마스크 식이다. RTT 없이 알파만 곱한다(`composer.ts:722-746`).

### 1.4 "needs input" 효과에 입력을 주는 방식
- 필터는 `params.childNode`로 **앞서 누적된 형제 합성 식**을 받는다(`composer.ts:1143-1160`). 자식이 중첩돼 있으면 그 하위 트리의 식을 받는다. pointwise는 이 식을 그대로 쓰고, gather는 `convertToTexture(childNode)`로 텍스처화한다.
- warp는 `uvRemap({uv, mask, uniforms,...}) → {uv, mask}` 계약을 따르는 **좌표 함수**다. 같은 `map:` 정의 하나가 RTT 경로와 analytic 접기 경로 양쪽에 쓰인다(`shaders/Liquify/index.ts` 주석, `std/warps.ts`). transparent edge 모드만 coverage(mask)를 바꾼다(`composer.ts:1316-1330`).
- 이전 프레임 입력: `std/inputs/self.ts`(selfOutput), `history.ts`, `trail.ts`가 있다. 피드백 계열은 1.6 참고.

### 1.5 중간 텍스처 포맷과 해상도
- **RTT = `rgba16float`, 캔버스와 같은 크기**(`passManager.ts:128`, `textures.ts:8`). 반해상도 RTT는 없다. 리사이즈하면 destroy 후 재생성하고, 해당 텍스처를 참조하던 바인드 그룹을 전부 다시 만든다. 다시 만들지 않으면 "Destroyed texture used in a submit"로 프레임 전체가 날아간다(`passManager.ts:487-520`).
- **블러는 캔버스와 분리된 고정 compute 해상도**를 쓴다. 기본 1024×640(1080p의 0.5× 정도)이고 리사이즈해도 재할당하지 않는다. 바뀌는 것은 유니폼 하나다. 분리형 가우시안 H/V 2패스, 반커널 24(49탭)이고, 반경이 커지면 탭 수를 늘리지 않고 **탭 간격(stride)을 벌린다**(`kit/blur.ts:1-15`, `:63-77`, `:130-140`). 중간·출력 포맷은 rgba16float다. 32F는 필터링이 안 되고 대역폭만 2배라서다(`kit/blur.ts:66-77`).
- **bloom**: 밝기 추출을 0.5× 해상도, 최대 1024로 하고 같은 compute 가우시안을 쓴다(`std/inputs/bloom.ts:34-36`). **밉 피라미드(dual-kawase 등)는 쓰지 않는다**. 큰 반경은 stride 확장으로 처리한다.
- Glass의 프로스트 블러는 캔버스 해상도 가우시안이다(`shaders/Glass/index.ts:20-55`).
- 데이터 텍스처는 r16f/r32f/rg16f/rg32f/rgba8/rgba16f/rgba32f(`textures.ts:20-29`). 32F 텍스처는 `unfilterable-float`로 선언하고 `textureLoad`로만 읽는다. Android에 `float32-filterable`이 없기 때문이다(`composer.ts:451-460`, `:1667-1676`).

### 1.6 시뮬레이션과 피드백(ping-pong)
- `createFeedbackTrailSim` scaffold: 상태 텍스처 **ping-pong 쌍 + 프래그먼트가 읽는 display 사본**의 3장 구조다. 스토리지 텍스처는 같은 디스패치에서 읽고 쓸 수 없고, 프래그먼트는 write-only 스토리지를 샘플할 수 없기 때문이다. 포맷 rgba16f/32f, 해상도는 구조적(compile-time)이다(`gpu/scaffolds/feedbackSim.ts:1-28`, `:74-77`). 사용처는 TimeTrail(640², 모바일 384², `shaders/TimeTrail/index.ts:43`), DataMosh, KeyFrames.
- 유체(Smoke/InkFlow/SmokeFill 256², Fog 등): Stable Fluids. curl → vorticity confinement → divergence → J× Jacobi → gradient subtract → advect. 압력을 **warm start**(지우지 않음)해서 프레임 간 수렴을 누적하고 반복은 약 10회다. 상태는 스토리지 버퍼, 출력은 rgba16float 텍스처라 업샘플 시 하드웨어 bilinear를 쓴다(`gpu/scaffolds/fluids.ts:1-60`, `:730-742`).
- CursorRipples: 128² 높이장, **2-history** ping-pong(파동 방정식이 t-1과 t-2를 읽음), 포인터 속도로 splat, gradient를 RG 변위장으로 유도한다. `rest: {settlesWhen:'derived-from-damping'}`로 **감쇠에서 계산한 정착 시간 뒤에는 디스패치를 멈춘다**(`shaders/CursorRipples/index.ts:11-33`). Liquify는 스프링-질량 격자 시뮬로 같은 정착 게이트를 쓴다(`shaders/Liquify/index.ts` 주석).
- ReactionDiffusion 512². 에이전트/파티클(Boids, ParticleFlow)은 `createAgentSystem`(스토리지 버퍼, 디바이스 티어별 개수, `gpu/scaffolds/agentSystem.ts:50-68`).
- **CursorTrail은 시뮬이 아니다**: CPU가 커서 경로를 최대 64점 폴리라인으로 기록해 64×1 rgba16f 데이터 텍스처로 올린다. 프래그먼트가 점을 순회하며 round-cone(캡슐) SDF를 평가한다. 해상도와 무관한 분석적 가장자리를 얻고, 예전 128² 스탬프/감쇠 그리드를 대체했다(`shaders/CursorTrail/index.ts:16-31`).

---

## 2. 성능 기법(구체)

### 2.1 픽셀 불변 값의 CPU 호이스팅
- **MeshGradient anchors**: 색점 8개의 위치는 count/seed/drift/aspect/time에만 의존한다. 그래서 `onBeforeRender`에서 CPU가 한 번 계산하고 `extraFields`(`array<vec4f,4>`)로 업로드한다. 키가 바뀔 때만 쓰므로(dirty key) 정지 상태면 아무것도 쓰지 않는다(`std/paint/fields.ts:691-715`, 호출 `shaders/MeshGradient/index.ts:199`). 이렇게 프래그먼트마다 반복되던 "8 × (해시 4 + 삼각함수 4 + sqrt)"를 없앴다(`utilities/scatterAnchors.ts:1-14`). CPU 쪽은 `Math.fround`와 DataView bitcast로 GPU 해시를 **비트 단위로 같게** 재현하고, 골든 테스트로 고정한다.
- 같은 패턴: 3D 셰이프의 회전 구조체를 CPU에서 미리 계산(`sdf3d.ts` RotStruct), 볼류메트릭 필드 도메인 파라미터를 `_vf*` extraFields로 전달(`sdf3d.ts:2842-2870`), FilmGrain 애니메이션 시간을 CPU에서 누적(`std/effects/color.ts:220-240`), 컬러 스톱을 작업 색공간으로 CPU 사전 변환(`gpu/uniformBridge.ts:24-45`, `convertedColorsArray`).
- 규칙화: 프리미티브는 유니폼을 직접 할당할 수 없다. 필요한 CPU 필드를 `*_EXTRA_FIELDS` 상수로 내보내고, 소비 셰이더가 자기 `extraFields`에 펼친다(`kit/PRIMITIVES.md` C4).

### 2.2 compile-time vs runtime prop, 재컴파일 정책
- 구조 해시 입력(`collectStructuralHashInputs`, `composer.ts:1817-1890`): tone, flipY, premul + 노드별 id/parent/이름/rev/blend/mask/order/visible/**opacity 버킷(0/≠0)**/transform 활성 여부 및 edges/bbox 모드/requiresRTT/maps 키/`compileTime` prop 값. 렌더러는 `aopac:<id>:<opacity<1>`도 추가한다(`gpu/index.ts:1629`). opacity가 1에서 내려가는 순간 한 번 재합성되고(mix 경로), 그 뒤 슬라이더 값은 유니폼이다.
- 선언적 재컴파일 규칙: `recompile: crosses(0)` 또는 `recompileWhen(fn)`(`std/types.ts:27-41`). 예: MeshGradient `variation`이 0이면 노이즈 읽기를 컴파일에서 빼고(Perlin-3D 1회 절약), 0보다 크면 유니폼 쓰기만 한다(`shaders/MeshGradient/index.ts:111-117`, `:184-193`). Glass의 `blur`와 `aberration`은 0을 넘을 때만 재합성해서 블러 패스와 3/9/27탭 구조가 생기거나 사라진다(`shaders/Glass/index.ts:186-205`). Aurora `curtainCount`는 compile-time이라 꺼진 커튼은 코드 자체가 없다(`shaders/Aurora/index.ts:204-210`).
- 반대 방향의 판단: MeshGradient `count`는 일부러 런타임이다. compile-time이면 슬라이더 눈금마다 재컴파일되기 때문에, 고정 8 루프 + 런타임 게이트를 쓴다(`MeshGradient/index.ts:99-104`).
- **identity bypass**: 강도가 0인 필터는 자식을 그대로 반환한다(코드 미생성). 단 map 드라이버가 걸린 prop은 bypass를 거부한다(픽셀마다 값이 다르므로). mouse/auto 드라이버는 감지하지 못하는 알려진 함정이다(`kit/PRIMITIVES.md` "The identity bypass is blind to mouse/auto drivers").
- 함정 문서화: "구조적 값을 유니폼으로 읽으면 첫 값에 얼어붙고, 런타임 값을 JS에서 분기하면 바뀌는 프레임마다 재컴파일된다"(`kit/PRIMITIVES.md` C5).

### 2.3 파이프라인 캐시와 공유
- **구조 해시 → 합성 캐시**: FNV-1a 32비트 + 길이(`pipelineCache.ts:23-35`). LRU 4개라서 편집 중 왔다 갔다 해도 즉시 복귀한다(`:79`). **swap-when-ready**: 새 합성이 첫 프레임을 성공적으로 그릴 때까지 이전 합성을 계속 그리므로 재컴파일 중 깜빡임이 없다(`pipelineCache.ts:11-17`).
- **비동기 컴파일**: `pipeline.initAsync()`를 백그라운드로 돌리고 `compiled` 플래그가 서면 교체한다(`gpu/index.ts:1837-1862`, `passManager.ts:363-371`). 실패한 구조는 해시별로 기억해 같은 구조를 매 프레임 재시도하지 않는다(`gpu/index.ts:2922-2945`).
- **렌더러 간 파이프라인 공유**: 같은 디바이스의 렌더러들이 **위치 기반 별칭**으로 만든 구조 해시가 같으면 렌더 파이프라인을 재사용하고, 바인드 그룹은 소유자의 레이아웃 객체로 각자 만든다. 버퍼/텍스처는 공유하지 않는다. 참조 카운트를 두고, 아무도 쓰지 않는 항목은 8개까지 유지한다(`gpu/sharedPipelines.ts:1-27`, `:61`). 색만 다른 복제 타일은 WGSL 생성과 GPU 컴파일을 통째로 건너뛴다.

### 2.4 유니폼 패킹과 업로드
- 합성 하나에 **유니폼 버퍼 1개**: `struct{ n_<id>: NodeStruct, ..., _sys: System }`, 그룹 0에 단일 바인딩(`gpu/uniformStore.ts:1-25`). 필드 핸들마다 CPU 미러를 두고, 쓰기는 dirty 집합에 모았다가 **프레임당 1회 `buffer.patch`**로 병합 flush한다(`uniformStore.ts:678-700`, `:922-`).
- 배열은 vec4 원소로 팩킹한다. WGSL uniform 주소 공간은 배열 stride 16바이트를 요구하므로, 컬러 스톱 위치 8개는 `array<vec4f,2>`에 4개씩 넣는다(`uniformBridge.ts:33-50`). 가중치 배열 같은 큰 배열은 readonly storage로 보낸다(`kit/blur.ts:22-26`).
- 노드 구조체는 hidden `_pad`로 16바이트에 맞춘다(decorator는 partial patch 불가). 총 크기가 `maxUniformBufferBindingSize`(보통 64KB)를 넘으면 `limit-exceeded` 에러로 명시적으로 실패한다(`uniformStore.ts:888-903`).
- `_sys`: time, viewportSize, logicalViewportSize, aspect, pointer, pointerActive(`gpu/index.ts:2812-2826`).

### 2.5 프레임 페이싱
- `frameGate`: 화면 밖이면 **1fps**(`OFF_SCREEN_FPS_INTERVAL=1000`), 화면 안이면 60fps 상한 `1000/60-1`ms(1ms 지터 허용). 판정은 `performance.now()`가 아니라 **RAF 타임스탬프**로 한다. 그렇지 않으면 정시 프레임이 15.5ms로 재어져 건너뛰는 히치가 생긴다. delta는 0.1s로 clamp한다(`gpu/frame.ts:160-224`).
- IntersectionObserver `rootMargin:'128px'`(`gpu/index.ts:3772-3778`). `forceFullFrameRate`는 숨겨진 캔버스 파트너 통합용으로, 오프스크린 스로틀을 끈다(`frame.ts:178-186`).
- **타일별 fps 상한** `setFrameRateCap`: 화면에서 80px짜리 타일은 60fps를 받을 자격이 없다는 논리다. 최저 10fps로 clamp하는데, 그 아래로 내리면 0.1s delta clamp 때문에 애니메이션 시간을 잃는다(`gpu/index.ts:4047-4056`).
- 스프링 드라이버(mouse smoothing)는 1/60s 서브스텝으로 적분한다. 1fps 오프스크린이나 탭 복귀 때 0.1s 스텝이 들어오면 발산하던 버그를 막는다(`frame.ts:20-58`).
- RAF가 멈춘 상태에서도 포인터 이동이 오면 `requestRender()`로 on-demand 1프레임을 그린다(`gpu/index.ts:3355-3358`). 별도의 "정지 장면 감지 후 렌더 중단"은 없다. 대신 시뮬과 3D 프리마치가 dirty key와 정착 게이트로 GPU 작업을 건너뛴다.
- `prefers-reduced-motion` 처리는 엔진 코어에서 찾지 못했다 [inf: 호스트 책임으로 보임].

### 2.6 모바일 변형 (`isMobileGpuViewport`)
정의: `(pointer: coarse)`이고 CSS 기준 긴 변이 1366px 이하. **셰이더 빌드 타임에 한 번만 읽는다**(리사이즈로 재컴파일하지 않음)(`utilities/device.ts:9-23`). 바뀌는 것:
- DPR 상한: 데스크톱 2, 모바일 1.5. 문서 설명은 "2.0 대비 프래그먼트 호출 약 44% 감소, 단일 최대 레버"(`device.ts:25-36`, `gpu/index.ts:2659-2662`).
- MeshGradient: 도메인 워프 2단 → 1단(노이즈 읽기 4 → 2)(`MeshGradient/index.ts:170-176`).
- LiquidMetal/Chrome: 채널별 분산(크로매틱 split) 제거, 3채널이 같은 평가를 공유(`LiquidMetal/index.ts:95`, `:126-140`).
- 3D 레이마치 스텝: MIN/MAX/SCALE 96/384/220 → 64/224/140(`kit/sdf3d.ts:715-721`). 볼류메트릭 필드 해상도 1536 → 768(`:1000-1016`). 활성 영역은 디바이스 픽셀 footprint의 0.5배를 목표로 한다(`:1041`). 리마치는 변경된 프레임 2개 중 1개만 한다(`:2842-2845`).
- 보셀 그리드 192 → 128, 그림자 1024 → 512, 스텝 상한 720 → 288(`kit/voxels.ts:56-63`, `:373`). 렌즈 탭 50 → 24(`kit/lensParts.ts:16-25`). SVG SDF 2048² → 1024²(`kit/sdf.ts:514-516`). Surface3D compute 1600 → 960, 마치 16 → 12. PrismaticGlass 스펙트럼 샘플 축소. Nebula 스텝 축소. 에이전트 수 티어(`agentSystem.ts:68`).
- 디바이스는 `powerPreference: 'high-performance'`, 선택 기능 `float32-filterable` / `timestamp-query`, 어댑터가 허용하는 최대 한도까지 limits를 올려서 요청한다(`gpu/root.ts:40-66`).

### 2.7 적응형 품질과 해상도 스케일
- **런타임 FPS 기반 적응형 해상도는 없다**(`device.ts` 주석에 "adaptive resolution"이라는 말만 있음). 대신 "콘텐츠 footprint 기반" 적응이 있다. 3D 필드의 활성 해상도를 화면 footprint에 맞춰 `[256…1536]` 버킷(64의 배수, 약 1.25배 간격)으로 고르고, 축소 쪽에 데드밴드(0.78)를 둬서 경계에서 매 프레임 리마치하지 않게 한다(`kit/sdf3d.ts:1018-1050`).
- 상태 키가 같으면 "진짜 정지"로 보고 리마치하지 않는다(`sdf3d.ts:2856-2857`).
- 캔버스 크기는 `cssSize × DPR`이 뷰포트와 `maxTextureDimension2D`를 넘지 않게 비율을 유지하며 clamp한다(`frame.ts:126-137`).
- 3D 마치 예산 자체도 적응형이다. 스텝 상한을 바운딩 반경에 비례시키고(`steps = clamp(rBound·SCALE, MIN, MAX)`), 광선이 바운딩 구를 벗어나면 즉시 빠져나온다. 결국 깊은 형상을 비스듬히 볼 때만 비용을 낸다(`sdf3d.ts:707-721`).

### 2.8 루프 상한, 노이즈, 정밀도, 디더
- **고정 N 루프 + 런타임 게이트**: `for i < 8 { active = select(0,1, i < count-0.5); w = active/pow(d,p) }`(`kit/fields.ts:430-449`). fbm은 `fbmGated` 빌더를 쓴다. `maxOctaves`는 구조적(WGSL에 구움)이고 옥타브 수는 런타임 인자이며, 옥타브마다 황금각 드리프트를 줘서 평행이동이 아닌 간섭을 만든다(`kit/CATALOG.md:499-519`, `kit/fields.ts:151-185`). 반환값은 `(acc, totalWeight)`이고 정규화는 호출자가 한다.
- **노이즈는 100% 절차적**(노이즈 텍스처 없음). MaterialX 포팅 정수 해시 Perlin/Worley(`mx*`, `kit/noise.ts:30-360`)와 `hash11..hash33`, value/perlin/gabor/curl/wavelet/blue(`blue12`, `hilbertBlue12`)/stone/wool/erosion/paper(`kit/noise.ts:397-860`). 정책은 **새 셰이더는 비트 정확한 정수 해시**를 쓰고, 레거시 sin-fract 해시는 기존 룩 보존용으로 동결한다(`kit/PRIMITIVES.md` D-6).
- 정밀도: 셰이더 수학은 f32, 중간 RTT는 fp16. 종횡비 나눗셈은 항상 `max(vp.y, 1e-6)`로 보호한다. 높이 0인 첫 프레임의 NaN이 전파되는 것을 막기 위해서다(`PRIMITIVES.md` D-1, `MeshGradient/index.ts:154-155`).
- **디더**: 전역 최종 패스 디더는 없다. 대신 그라디언트성 생성기가 `dithered()`를 명시적으로 호출한다. 시간 시드 해시 ±0.002(`kit/tone.ts:218-224`, `std/paint/compose.ts:135-139`, `MeshGradient/index.ts:213`). Heat 계열은 ±0.006 해시 디더(`kit/gradientPaints.ts:611-615`). 블러 탭 지터로 탭 comb도 디더링한다(`kit/blur.ts:183`). 밴딩 방지는 fp16 중간 버퍼 + 생성기 단위 디더 조합이다 [inf].
- 미분 함수 주의: `wrapRamp`는 서브픽셀 폭 밴드를 0.5로 페이드해서 깜빡임을 막는데, `fwidth`를 쓰므로 비균일 제어 흐름 안에서는 금지다. 대체로 미분 없는 `foldRamp`를 쓴다(`std/paint/fields.ts:718-745`).

### 2.9 GPU 타이머와 예산
- `timestamp-query`가 있으면 패스마다 begin/end 타임스탬프를 기록하고, 라벨별로 합산해 렌더러별 GPU 바쁜 시간을 낸다. Chromium은 100µs로 양자화하므로 여러 프레임을 평균한다(`gpu/gpuTimer.ts:1-40`). 최종 패스 라벨이 "모든 인라인 레이어"를 뜻한다는 점이 프로파일 해석의 핵심이다(`passManager.ts:23`).
- `PerformanceTracker`: 60프레임 원형 버퍼, 16.67ms 예산, jank/p99/stddev, `rttNodeCount`, complexityScore, intensityScore 0~100(`core/performanceTracker.ts:1-60`). **예산 초과 시 자동 품질 저하 로직은 없다**(관측용).

---

## 3. 안정성

- **에러 깔때기**: `GpuFailureReason` = unsupported / no-adapter / no-device / init-failed / device-lost / out-of-memory / gpu-error / render-failed / limit-exceeded(`gpu/support.ts:22-44`). 이 중 **페이지 전역 이유**(unsupported, no-adapter, no-device, out-of-memory, gpu-error)는 한 번 래치되면 새 렌더러가 디바이스 요청 자체를 하지 않는다. 셰이더 여러 개가 각자 디바이스를 요청해 같은 GPU를 고갈시키며 "탭이 얼어붙는" 연쇄를 막는다(`support.ts:240-276`).
- `uncapturederror` 핸들러: `preventDefault()`로 콘솔 스팸을 막는다. OOM과 internal은 즉시 치명적이다(계속 submit하면 탭이 하드 프리즈됨). validation은 5초 창 안에서 32회까지 허용한다(`gpu/index.ts:110-112`, `:3540-3586`). 연속 렌더 예외 5회면 `render-failed`(`:119`, `:3534`).
- **디바이스 손실 복구 + 크래시 루프 가드**(`gpu/recovery.ts:1-36`): 손실되면 새 디바이스로 즉시 재빌드한다. 같은 합성이 30초 안에 3번 손실되면 재시도를 중단한다. 사용자 WGSL 레이어가 있었다면 그것을 용의자로 꺼서 나머지만 재빌드하고, 없으면 포기한다(투명 캔버스 + `onUnavailable`). validation 실패도 사용자 WGSL 레이어를 즉시 끈다. 꺼진 레이어는 **정의가 바뀌어야만** 다시 켜지고, 경고는 레이어당 `console.warn` 1줄이다.
- 손실된 디바이스 재사용 금지: WebGPU는 손실된 디바이스의 API 호출을 조용히 no-op으로 만든다. 그래서 `lostDevices` WeakSet으로 걸러 낸다. 기본 루트는 **promise를 캐시**해서 같은 틱에 마운트된 여러 `<Shader>`가 디바이스 요청 1회로 수렴하게 한다(`gpu/root.ts:86-125`). 디바이스당 `device.lost` 핸들러는 하나이고 콜백 집합으로 팬아웃한다.
- **커스텀 셰이더 진단**: 합성 전체 모듈의 에러 줄 번호로는 작성자가 할 수 있는 게 없다. 그래서 사용자 함수마다 작은 프로브 모듈을 만들어 `getCompilationInfo()`를 받고, 작성자의 블록과 파일 줄로 역매핑한다(타임아웃 600ms, 최대 에러 4개)(`gpu/wgslDiagnostics.ts:1-25`). 사용자 WGSL이 있는 합성만 처음 몇 프레임 동안 `pushErrorScope('validation')`로 감싸고, 실패하면 "broken"으로 표시해 마지막 정상 프레임을 유지한다(`gpu/index.ts:2962-2985`). 빌드 중 예외는 `LayerBuildError`로 **가장 안쪽 레이어 이름**을 붙인다(`composer.ts:1052-1064`).
- **한도 초과**: 유니폼 64KB(2.4), 패스당 샘플 텍스처 수가 디바이스 한도(기본 16)를 넘으면 경고(`passManager.ts:130-134`, `:216-219`). 32F 텍스처는 unfilterable로 선언한다(Android).
- **다중 인스턴스**: 디바이스와 TgpuRoot는 페이지 단위로 공유하고, 캔버스 컨텍스트만 렌더러별이다. 파이프라인은 구조 해시로 공유하고(2.3), 시간은 공유 원점 시계로 동기화하며(`frame.ts:139-156`), 타일별 fps 상한과 성능 추적은 보이는 타일만 켠다(`gpu/index.ts:4057-4062`).
- **리사이즈**: ResizeObserver(contentBoxSize) → RAF 1회로 합치고, 같은 요청이면 무시한다(dedupe). 그다음 텍스처 상한 clamp → 적용(`gpu/index.ts:2756-2795`). RTT를 재생성하면 바인드 그룹도 재구축한다(1.5). 블러와 3D 필드는 리사이즈 때 재할당하지 않는 설계라서 드래그 리사이즈 중에도 메인 스레드가 멈추지 않는다(`kit/blur.ts:1-9`, `sdf3d.ts:1007-1015`).

---

## 4. 프리미티브 분류와 대표 컴포넌트

### 4.1 패밀리
| 패밀리 | 내용 (출처) |
| --- | --- |
| 좌표/프레임 | aspectOf, aspectCorrectedUV, toPolar/fromPolar, rotate2, seamlessAngularField(atan2 seam을 양쪽 분기 크로스페이드로 제거), radialFrame, beamFrame (`kit/CATALOG.md:157-305`, `std/paint/light.ts:211-238`) |
| 타일/셀 | squareTiling, hexTiling, triLattice, cellCentreUV, cellHash(동결) (`CATALOG.md:307-417`) |
| 노이즈/필드 | mx Perlin/Worley/cell, value, perlin(+미분 perlin12d), simplex, gabor, curl(2D/3D), wavelet, blue/hilbertBlue, stone/wool/erosion/paper, fbmGated, domainWarp1/2(IQ식), warpStep(연쇄형), cellular nearest2 (`kit/noise.ts`, `kit/fields.ts`, `std/paint/noise.ts`) |
| 필드→색 | toneRemap 변형표, noiseColor(stops 또는 색), standardPalette(멀티 스톱, 색공간), colorLadder3, cosinePalette, wrapRamp/foldRamp, rgbDither (`std/paint/fields.ts`, `kit/tone.ts`) |
| 2D SDF/마스크 | circle, ellipse, roundedRect, polygon, star, flower, heart, cross, ring, vesica, crescent, trapezoid, teardrop, parallelogram, arc + 라이브러리 sdSegment/Capsule/Bezier/Gear, smoothUnion/Subtract/Intersect, onion. strokeMaskFromSdf, fillStrokeColor, aa footprint/quilez 필터 (`std/shape.ts`, `std/library/sdf.ts`, `kit/aa.ts`) |
| 3D SDF | sphere, cube, torus, capsule, cone, cylinder, ellipsoid, hemisphere, octahedron, dodecahedron, pyramid, prism, gem, diamond, gyroscope, helix, link, ribbon, blob, metaballs(최대 8), svgExtrude (`kit/sdf3d.ts`) |
| 재질/조명 | geometricNormal, marchedNormal, nudgeNormal, perlinSlope, viewRay, keyLightAt, sharpGlint, schlickFresnel, fresnelBoost, ward 이방성 스펙큘러, studioSoftboxes(절차적 환경), beerLambert, opticalThickness, shellRefract, lightfields 10종 (`std/paint/materials.ts`, `kit/lighting.ts`, `kit/lightfields.ts`) |
| 빛 효과 | rayBands, noiseRays, glowAt, ringBand, lensGhost/flare*(렌즈 플레어 분해), beamBloom/Streaks, vignetteMask, screenGlow, coverageOver (`std/paint/light.ts`) |
| 패턴 | checker, stripes, zigzag, dotLattice, grid/hex/tri lines, brick, truchet, weave, isoCubes, halftone(dotScreen/cmyk), ordered dither (`std/paint/patterns.ts`) |
| 볼륨 | interiorRay, parallaxPlane, turbulentMedium, volumeMarch, voxelSurface, irradiance(gather) (`std/paint/volume.ts`, `radiance.ts`, `voxels.ts`) |
| warp | mirror, flip, bend, bulge, twirl, kaleidoscope, stretch, wave, polar, cornerPin, perspective, concentricRings, flowNoise, slicedSlide, barOffset, gridCellDisplace, liquidDisplace, displaceByLayer (`std/warps.ts`) |
| 마스크/밴드 | softBand(아래/위 비대칭 페이드), softDisc, crispFill/Stroke, radialMask (`std/mask.ts`) |
| 모션/신호 | phase, cycle, pulseTrain, oscillate, flashes, easeIn/Out, pingPong, stagger, springStep, impulse, jitterHold; pointer, pointerSpeed(텔레포트 가드) (`std/motion.ts`, `std/signal.ts`, `std/library/motion.ts`) |
| 필터 | 색 16종(hueRotate…lutAtlasGrade), blur 계열(gaussian/channel/progressive/tiltShift/bokeh/motion), bloom, rgbSplit, scanlines, phosphor, glitch, pixelate, sharpen, kuwahara, sobel/linework, ascii(charGrid), refractedTaps(fluted), pageCurl, planarReflection (`std/effects/*`) |
| 전환 | revealMask(진행도 + 페더) × coverage(directional, radial, angular, cellGrid, bands, fold) (`kit/reveal.ts`, `std/effects/reveal.ts`) |
| 시뮬 | grid(wave, splat, gradient), stableFluids, feedbackSim, agentSim(boids/particles), springLattice, reactionDiffusion; 입력 child/previousFrame/blur/bloom/downsample/text/textField/pointerTrail/rasterize (`std/sim/*`, `std/inputs/*`) |

### 4.2 대표 컴포넌트 해부
1. **MeshGradient**(generator): 중심 기준 소용돌이 회전(`swirl × smoothstep(|r|)`) → IQ 도메인 워프 2단(mx Perlin-3D 4회, 모바일 1단 2회) → 부드러움 변동 노이즈(Perlin-3D 1회, `variation=0`이면 컴파일 제외) → CPU 사전 계산 앵커 8개에 대한 **역거리 가중(IDW)**, 지수 = softness → wrapRamp(fwidth) → 멀티 스톱 팔레트 → 해시 디더(`shaders/MeshGradient/index.ts:152-214`). 픽셀당 비용: 노이즈 4~5회 + 루프 8회(pow 8회). 지배 항은 워프다.
2. **Aurora**(generator): 커튼 4장(compile-time 수). 커튼마다 사인 3개를 합친 wavyLine 경로 + **커튼당 3D 노이즈 1회**(경로, 레이, 밝기가 공유) + rayBands(수직 깜빡임) + softBand 엔벨로프(아래는 날카롭게, 위로는 길게 페이드)를 쓰고, 가중 누적한 높이로 3색 사다리를 칠한다. 밝기는 누적광 × intensity, 알파는 밝기에서 파생한다(`shaders/Aurora/index.ts:142-225`). 비용: 노이즈 4회 + 삼각함수 수십 회. 저렴한 편이다.
3. **Godrays**(generator, 포스트 효과 아님): 중심 기준 극좌표 프레임(seamless 각도 + 반경) → 레이어 2개 × (seam-blended 노이즈 형상 2개의 **곱**, 반경을 시간으로 스크롤) → clamp → coverageOver로 배경에 straight-alpha 합성(`shaders/Godrays/index.ts:64-74`, `kit/gradientPaints.ts:493-540`). 화면 공간 방사 블러가 아니라 **절차적 각도 노이즈**라서 RTT가 0이다.
4. **Glass**(shapeEffect, requiresChild + requiresRTT): 자식 RTT 1개(블러 입력과 렌즈 샘플이 공유), blur>0이면 캔버스 해상도 compute 가우시안 추가. 셰이프 필드 샘플(3D면 프리마치 텍스처를 bicubic 16-load 1탭으로 읽고 해석적 기울기를 `.g/.b`에 구움, SVG면 CPU/GPU가 구운 전방 차분) → 법선 → `glassLensUVs`(굴절 + innerZoom) → 블러/분산 탭 트리(1/3/9/27탭, compile-time) → `glassComposite`(방향 하이라이트, Phong 반벡터, fresnel 림, 틴트). 픽셀별 early-out은 없다. 셰이프 밖에서는 `mix(base, lit, 0)`으로 통과시킨다(`shaders/Glass/index.ts:57-89`, `kit/effects/glass.ts:1-30`). 구운 기울기가 FD 탭 48 load를 16으로 줄인다(`Glass/index.ts:124-133`).
5. **LiquidMetal**(shapeEffect, 자식 불필요): 셰이프 필드 → geometricNormal(bevel) → 표면 패턴 좌표(`pattern:'raw'`)에서 flowWarp 도메인 워프 + perlinSlope(Perlin 기울기)로 법선을 nudge(용융 주름) → 원근 시선 벡터 반사 → **절차적 스튜디오 소프트박스 3개**를 반사 방향으로 조회 → sharpGlint 스펙큘러 → 데스크톱만 RGB 분산(채널별 스튜디오 재평가)(`shaders/LiquidMetal/index.ts:88-140`). 환경맵 텍스처 없이 해석적 환경을 쓰는 것이 핵심이다.
6. **Halftone**(gather 필터): 자식 RTT를 셀당 1회 샘플하고, 밝기로 회전한 점 격자 반경을 조절한다. cmyk 모드는 판 4장 × 스크린 각도 × 감법 투과 곱셈이며, style은 compile-time 분기(`chosenBy`)다(`shaders/Halftone/index.ts:136-153`, `std/paint/patterns.ts:835-885`). 비용은 RTT 1회 + 탭 1~4회다.
7. **CursorRipples / Liquify**: 1.6 참고. 128² 파동 그리드나 스프링 격자 compute + 정착 게이트 + 변위장으로 자식 UV를 밀기(크로매틱 R/B split). Liquify는 warp이므로 analytic 접기 경로에도 탄다(`uvRemapIdentityWhen`으로 텍스처가 없으면 항등). 픽셀 비용은 변위 텍스처 1탭 + 자식 1~3탭으로 작고, 비용은 저해상도 compute에 있다.
8. **전환(RippleWipe/NoiseDissolve 등)**: pointwise. coverage 필드(radial.bands(rings), 노이즈 등) 대 progress 임계, ±feather 소프트 프런트를 양 끝에서 완전히 비도록 리맵하고 자식 알파만 스케일한다. RTT 0(`std/effects/reveal.ts:273-289`, `shaders/RippleWipe/index.ts:53-58`). PagePeel/BarnDoors 같은 기하형은 warp/gather일 수 있다 [inf].
9. **FilmGrain**: pointwise. `colorOps.filmGrain(uv, viewport, strength, bias, animTime)`이고, 애니메이션 시간은 CPU가 누적한다(`std/effects/color.ts:220-245`). 픽셀당 해시 몇 번이 전부다.

---

## 5. 셰이프와 셰이프 효과

- **Shape 레이어(15종)**: `defineSdfShapeShader` scaffold. 본문은 `shapeLocalCoords`(종횡비 보정, 중심, 회전) → `distance` 식 하나 → `strokeMaskFromSdf` → `fillStrokeColor`(`gpu/scaffolds/sdfShape.ts:1-30`). 생성기이므로 인라인이고 마스크 소스로도 쓰인다. prop 키 순서가 유니폼 구조체 멤버 순서가 되므로 순서가 의미를 가진다.
- **셰이프 효과 spine `shapedSurface`**(`std/paint/shapedSurface.ts:1-120`): 공통 `shape` prop(JSON)을 해석해 필드를 공급한다. `SurfaceFrame`은 `sdfUV`, `surf0`(.x 부호 거리, .yz 패턴 좌표 또는 구운 기울기, .w 깊이), 이웃 탭(forward/central stencil), `sampler`/`gradSampler`/`texelSampler`, `volumetric`(빌드 타임 bool), `childTexture`, `depthSlope`를 준다. 효과는 `surface(frame, params)`만 작성한다. 옵션: pattern(none/raw/triplanar), chord(span/firstLobe), stencil, bakedGradients, centreTap(fast/quality), placeUV(셰이프 전체 흔들기).
- 필드 소스 3종(`kit/sdf3d.ts:1964-2010`의 `resolveShapeFieldSampler`):
  1. **2D 해석적 SDF**(`*SDF` 타입): 프래그먼트에서 직접 평가하고, 파라미터는 `ANALYTIC_SDF_EXTRA_FIELDS`로 CPU에서 공급한다.
  2. **3D 솔리드**(`*3D` 타입 22종): compute로 **프리마치**해 필드 텍스처(거리, 패턴/기울기, 깊이)를 만든다. 상태 키(회전, 크기 등)가 바뀔 때만 다시 마치하고, 활성 해상도는 footprint 버킷을 따른다(2.7). 프래그먼트는 bicubic(16 load) 또는 fast bilinear로 샘플만 한다. 즉 **매 프레임 레이마치가 아니라 변경 시 1회 마치 + 텍스처 조회**다.
  3. **SVG**: `{type:'svg', svgUrl}`. 브라우저 래스터 → `copyExternalImageToTexture`(CPU 리드백 없음) → compute 4단계: ① seed(Gustavson-Strand edtaa로 AA 커버리지와 Sobel 방향에서 서브픽셀 엣지점 추정, 반투명 평면은 제외) ② **Jump Flooding**(log₂N 패스 + 보정 1패스, rg32f) ③ resolve(엣지 접선까지의 거리, 커버리지로 부호) ④ finalize(.r 거리, .gb 전방 차분 기울기, EPS 0.01)(`kit/svgSdfGenerate.ts:1-24`). 해상도는 데스크톱 2048², 모바일 1024²(`kit/sdf.ts:514-516`). 측정치(Apple GPU warm): 2048²에서 GPU 약 2.5ms + 브라우저 래스터 약 2ms, 원 대비 평균 거리 오차 0.02텍셀, 법선 rms 1.4°. 1회성 셋업이고, 실패하면 레거시 512² `.bin`으로 폴백한다. 3D 압출(`svgExtrude3D`)은 이 필드를 프리마치 커널의 입력으로 쓴다.
- 효과별 소비 방식: Glass는 `child:'required'`, `stencil:'none'`(자체 탭), `bakedGradients:'all'`. LiquidMetal은 `pattern:'raw'`와 forward 3탭. Neon은 `stencil:'none'`에 자체 5점 FD와 cheap bilinear를 쓴다(`shaders/Neon/index.ts:51-60`). Neon은 자식이 필요 없는 발광 셰이프다.
- 셰이프 레이어링: 2D shape 레이어끼리는 일반 블렌드 접기로 쌓는다. 셰이프 효과의 `shape`는 레이어 트리와 독립된 **prop 안의 단일 필드**다. 여러 셰이프를 한 효과에 합치는 방법은 metaballs3D(최대 8)나 SVG 하나다 [inf: SDF smooth union을 레이어 단위로 합성하는 일반 메커니즘은 보이지 않는다].

---

## 6. 합성 레시피

저장소에 프리셋 JSON 픽스처는 없다. 레시피 출처는 `skills/shaders/SKILL.md:77-127`(4개)와 README(1개)뿐이다. 나머지는 역할 메커니즘(1절)으로 구성한 것이고 [inf]로 표시한다. 패스 수는 1절의 규칙으로 계산했다.

| # | 레시피 (아래→위) | 역할 조합 | 패스 |
| --- | --- | --- | --- |
| 1 | MeshGradient(oklab, speed .6) → SimplexNoise(opacity .12, **softLight**) → CursorTrail(opacity .5, **screen**) | generator + 저불투명 노이즈 그레인 + 인터랙션 오버레이 (SKILL.md "Hero background") | 최종 1 |
| 2 | ImageTexture(contain) → Glass(circleSDF, center=mouse-position, refraction 1.3, aberration .4, fresnel .25) | media + shapeEffect(굴절) (SKILL.md) | RTT 1 + 최종 |
| 3 | ImageTexture(cover) → Blur(60) → Vignette(.8) + HTML 헤드라인 | media + gather 필터 + pointwise 필터 (SKILL.md) | RTT 1 + 블러 compute 2 + 최종 |
| 4 | Circle(id=reveal, visible=false, radius auto-animate ping-pong) → LinearGradient(maskSource=reveal) | 숨긴 shape를 마스크로 (SKILL.md) | 최종 1 (마스크 인라인) |
| 5 | LinearGradient(oklch) → CursorTrail | generator + 트레일 (README) | 최종 1 |
| 6 | Aurora → Godrays(**screen**, opacity .4) → FilmGrain → Vignette [inf] | 생성기 2개 가산 + pointwise 2개 | 최종 1 |
| 7 | MeshGradient → Twirl → Bulge [inf] | 생성기 + warp 연쇄 (analytic fold, acceptsUVContext) | 최종 1 (RTT 0) |
| 8 | Plasma → FractalNoise(multiply, .3) → CursorRipples [inf] | 생성기 2개 + gather 시뮬 왜곡 | RTT 1 + 128² compute + 최종 |
| 9 | StudioBackground → Text(헤드라인) → LiquidMetal(svg 로고) → Glow [inf] | 배경 + media + shapeEffect(자식 불필요) + bloom | SVG SDF 1회 + bloom compute + RTT 1 |
| 10 | ImageTexture → Halftone(cmyk) → Duotone [inf] | media + gather 스타일라이즈 + pointwise 색 | RTT 1 + 최종 |
| 11 | [씬 A 스택] → NoiseDissolve(progress = 스크롤 상태) → 그 아래 [씬 B] [inf] | 전환 = pointwise 알파 마스크 (형제 순서로 B 위에 A를 dissolve) | 최종 1 |
| 12 | LinearGradient(id=g, hidden) → ImageTexture → Blur(intensity={type:'map', source:'g'}) [inf] | map 드라이버로 공간 가변 블러(틸트시프트풍) | map RTT 1 + 자식 RTT 1 + compute |
| 13 | Smoke(유체) → Glow → Grain(SimplexNoise softLight) [inf] | 시뮬 + bloom + 그레인 | 256² 유체 compute + bloom + RTT |

조합 규칙 요약: 배경은 **생성기 2~3개를 블렌드로 쌓고**(screen/softLight/multiply, 낮은 opacity) → 위에 pointwise 마감(grain, vignette, 색)을 얹는다. 여기까지 패스 1개다. 극적인 효과 하나(굴절, 시뮬, 블러)만 RTT를 쓴다. 인터랙션은 CPU 데이터(트레일 폴리라인)나 저해상도 시뮬로 만든다.

---

## 7. WebGL2/GLSL 엔진으로 옮길 수 있는 것과 없는 것

그대로 옮길 수 있는 것:
- **식 트리 접기 → 단일 프래그먼트 + 최소 RTT** 구조 전체. GLSL 문자열 생성으로 동일하게 구현할 수 있다. 블렌드와 마스크를 GLSL 함수 호출로 접고, `texture(u_rtt_N, uv)` 사용을 스캔해 패스별 샘플러를 바인딩한다.
- uvRemap 계약 + 연속 warp 접기 + push-down. 순수 프래그먼트 수학이다.
- 구조 해시 → 프로그램 캐시(LRU) + swap-when-ready + **`KHR_parallel_shader_compile`** 기반 비동기 컴파일(WebGPU `initAsync`에 대응), 같은 GL 컨텍스트 안의 프로그램 공유.
- 유니폼: 노드별 구조체를 **UBO 1개**(std140)로 묶고 dirty flush를 `bufferSubData` 1회로. 주의: WebGL2 `MAX_UNIFORM_BLOCK_SIZE` 최소값은 **16KB**다(WebGPU 64KB). 노드 수 상한과 `limit-exceeded` 같은 명시적 실패가 필요하다. 배열은 vec4 팩킹(std140도 16바이트 stride)을 쓴다.
- CPU 호이스팅(extraFields), compile-time/runtime 축, `crosses(0)` 규칙, identity bypass, 고정 N + 게이트 루프, 정수 해시(GLSL ES 3.00은 `uint`와 비트 연산 지원, `floatBitsToUint` 있음), 생성기 단위 디더, 종횡비 가드.
- 프레임 페이싱(RAF 타임스탬프 게이트, 오프스크린 1fps, 타일 fps 상한, 스프링 서브스텝), DPR 상한(모바일 1.5), `isMobileGpuViewport` 빌드 타임 분기, 텍스처 상한 clamp, 리사이즈 RAF 합치기.
- 분석적 CursorTrail(데이터 텍스처 + 캡슐 SDF 순회), 해석적 환경(스튜디오 소프트박스), 절차적 Godrays/Aurora.

변환이 필요한 것(compute → 프래그먼트 패스):
- **분리형 가우시안 블러/bloom**: 프래그먼트 H/V 2패스, 고정 저해상도 FBO(예: 0.5×, 장변 1024 상한)와 stride 확장 방식을 그대로 쓴다. WebGL에서는 **다운샘플 밉 체인(dual-kawase)**이 더 싸다 [inf]. 원본은 쓰지 않지만 WebGL2에 더 적합하다.
- **ping-pong 시뮬**(파동, 피드백, 반응-확산, 유체): FBO 2개(+ 2-history면 3개) 교차. "display 사본"은 불필요하다(프래그먼트가 FBO 텍스처를 직접 샘플). Jacobi 10회는 drawcall 10회다. 해상도 128~256²면 감당할 수 있다.
- **SVG→SDF JFA**: 프래그먼트 ping-pong으로 그대로 구현할 수 있다(log₂N 패스). RG32F 렌더 타깃은 `EXT_color_buffer_float`이 필요하고, 없으면 RG16F나 RGBA8 인코딩으로 대체한다.
- **3D 프리마치**: 상태 변경 시에만 필드를 FBO에 렌더하는 패턴은 그대로 옮길 수 있다(프래그먼트 레이마치 → RGBA16F 타깃). 32F 필터링은 `OES_texture_float_linear`가 필요하므로 16F를 기본으로 한다.
- 렌더 타깃 포맷: WebGL2에서 RGBA16F 렌더링은 `EXT_color_buffer_float`(또는 `EXT_color_buffer_half_float`) 확장이 필요하다. 없으면 RGBA8 + 디더로 폴백한다. 16F 텍스처의 선형 필터링은 WebGL2 코어다.

옮기기 어렵거나 피해야 할 것:
- **스토리지 버퍼 기반 에이전트/파티클**(Boids 등): 상태를 float 텍스처에 두고 프래그먼트로 갱신, 정점 셰이더에서 `texelFetch`로 읽어 인스턴스 포인트로 그린다. 이웃 탐색(boids)은 비싸므로 범위를 좁힌다.
- compute UV맵 체인(Surface3D), 원자적 연산이나 scatter 쓰기가 필요한 효과(PixelSort의 일부 등) [inf].
- timestamp-query GPU 타이머: `EXT_disjoint_timer_query_webgl2`는 지원이 들쭉날쭉하다(모바일 대부분 없음) [inf]. CPU 프레임 시간 + 품질 단계 하향으로 대체해야 한다.
- 디바이스 손실: WebGL은 `webglcontextlost`/`restored` 이벤트로 처리한다. 모든 GL 리소스를 재생성할 수 있도록 "IR에서 재빌드" 구조(원본과 같음)를 유지하면 그대로 옮길 수 있다. 크래시 루프 가드(30초 3회)와 페이지 전역 래치는 그대로 적용한다.
- `texture_external`(비디오 제로카피): WebGL2에서는 매 프레임 `texImage2D(video)` 업로드로 대체한다.

---

## Pottery 엔진에 주는 시사점

설계 규칙(구체):

1. **레이어 트리는 GLSL 식으로 접는다.** 생성기, shape, pointwise 필터, 블렌드, 마스크, warp는 전부 최종 프래그먼트 안의 함수 호출이다. RTT는 `toTexture(expr)` 하나로만 만들고, 패스마다 실제로 참조한 텍스처만 바인딩한다(자기 출력 금지).
2. **효과 메타데이터에 `kind` 4종을 강제한다**: `generator`(인라인), `pointwise`(인라인, 자식 색 입력), `warp`(uv → uv, coverage. 연속 구간은 접고, 아래가 생성기 하나면 RTT 0), `gather`(자식 RTT 1개). AI 에이전트의 비용 모델은 이 분류만 보면 된다. 패스 수 = gather 수 + transform/resample 수 + map 소스 수 + 1.
3. **RTT 트리거를 명시적 목록으로 관리한다**: gather, 레이어 transform, 리샘플 박스, 왜곡 위 마스크, map 소스. 항등 박스와 transform은 아무것도 내보내지 않는다. 에이전트가 "중첩 대신 형제", "opacity 0 대신 visible false"를 따르도록 lint한다.
4. **opacity=1 replace 필터는 `mix`를 생략한다**(아래 형제를 두 번 계산하는 버그 방지). opacity가 1을 처음 벗어날 때만 재컴파일한다.
5. **중간 버퍼는 RGBA16F, 캔버스 크기**를 쓴다. 블러/bloom/시뮬은 캔버스와 분리된 **고정 저해상도**(블러 장변 1024 / bloom 0.5× / 시뮬 128~256²)로 두고 리사이즈 때 재할당하지 않는다. 16F를 쓸 수 없으면 RGBA8 + 디더로 폴백한다.
6. **블렌드는 선형 RGB + straight alpha로 하고, sRGB 인코딩은 최종 패스에서 한 번만 한다.** RTT 내용은 premultiplied로 통일하고, gather 필터가 unpremultiply 꼬리를 책임진다.
7. **구조 해시 → 프로그램 LRU(4) + swap-when-ready + `KHR_parallel_shader_compile`.** 해시 입력은 트리 구조, kind, blend, mask, visible, opacity 버킷, transform 활성, compile-time prop 값이다. 색과 속도 같은 값은 절대 넣지 않는다. 컴파일 중에는 이전 프레임(또는 포스터)을 유지한다. 같은 페이지의 동일 구조 섹션은 프로그램을 공유한다.
8. **prop마다 `compileTime | runtime | crosses(x)`를 선언하게 한다.** 0이면 끄는 기능(variation, blur, aberration)은 `crosses(0)`, 개수류는 고정 N(≤8) 루프 + 런타임 게이트, 스타일 선택은 compile-time으로 둔다. identity bypass는 map이나 스크롤 드라이버가 걸린 prop에서는 금지한다.
9. **픽셀 불변 값은 CPU에서 계산한다**: 앵커, 회전 행렬, 팔레트 색공간 변환, 애니메이션 시간 누적. dirty key가 같으면 업로드하지 않는다. 프리미티브는 필요한 CPU 필드를 `EXTRA_FIELDS`로 선언한다.
10. **유니폼은 UBO 1개 + 프레임당 1회 flush**로 하고 16KB 상한을 사전 검사한다. 초과하면 조용히 깨지지 말고 "레이어 수를 줄이라"는 명시적 에러를 낸다.
11. **프레임 게이트**: RAF 타임스탬프 기준 60fps 상한(1ms 허용), IntersectionObserver(rootMargin 128px) 밖이면 1fps(또는 정지), delta clamp 0.1s, 스프링은 1/60s 서브스텝. 작은 타일과 섹션은 fps 상한(최저 10)을 둔다. 랜딩 페이지에서는 화면 밖 섹션을 **완전 정지**시키는 편이 더 낫다 [inf].
12. **모바일 티어는 빌드 타임 상수로** 둔다(`coarse && 장변 ≤ 1366`). DPR 상한 1.5, 워프 단계 절반, 레이마치 스텝 약 0.6배, 크로매틱 split 제거, 탭 수 절반, SDF 해상도 절반. 리사이즈로 재컴파일하지 않는다.
13. **정착 게이트**: 시뮬과 프리마치는 상태 키가 같거나 감쇠로 정착하면 디스패치를 생략한다. 인터랙션이 없을 때 GPU 비용이 0에 가까워야 한다.
14. **노이즈는 절차적 정수 해시로 통일한다**(sin-fract 금지, 비트 정확, CPU 미러 가능). fbm 옥타브 상한은 구조적, 옥타브 수는 런타임으로 둔다. 그라디언트성 생성기는 출력에 ±0.002 해시 디더를 의무로 붙인다. 미분 함수(fwidth)는 균일 제어 흐름에서만 쓴다.
15. **셰이프 효과는 spine 하나로 만든다**: `shape` prop → (2D 해석 SDF | 변경 시에만 렌더하는 3D 필드 텍스처 | SVG→JFA SDF 텍스처) → `SurfaceFrame{dist, grad, depth, childTexture}` → 재질 함수. 기울기는 필드 텍스처에 구워서 FD 탭을 없앤다. SVG SDF는 1024²(모바일)~2048²에서 1회만 생성한다.
16. **인터랙션 트레일은 시뮬보다 분석적으로**: 커서 경로를 CPU 폴리라인(≤64점) → 데이터 텍스처 → 캡슐 SDF 순회로 처리한다. 해상도와 무관하고 ping-pong이 없다.
17. **에러 깔때기**: 페이지 전역 실패(컨텍스트 생성 실패, OOM)는 래치해서 이후 섹션은 시도하지 않고 포스터로 대체한다. 컨텍스트 손실은 IR에서 재빌드하고, 30초 안에 3회면 포기한다. 커스텀(에이전트 생성) GLSL은 함수별 프로브 컴파일로 에러를 작성자 블록과 줄에 역매핑하고, 실패한 레이어만 끄고 나머지는 그린다. 빌드 에러에는 가장 안쪽 레이어 이름을 붙인다.
18. **관측은 패스 라벨 단위로**: "최종 패스 = 인라인 레이어 전부"라는 라벨 규약과 RTT 패스별 라벨을 유지한다. GPU 타이머가 없는 환경에서는 CPU 프레임 시간 p95가 예산을 초과할 때 품질 단계를 내리는 로직을 Pottery가 추가해야 한다. 원본에는 자동 하향이 없다.
19. **에이전트용 레시피 원칙**(6절): 배경 = 생성기 2~3개 블렌드 + pointwise 마감(패스 1개). "극적인 효과" 1개만 RTT나 시뮬 예산을 쓴다. 스크롤 전환은 pointwise reveal(progress = 스크롤)로 한다.
