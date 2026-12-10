# 표준 GLSL 조각

<!-- `design-system/components/effects/std/*.ts`에서 `node design-system/scripts/effects-reference.mjs`로 생성했다. 직접 고치지 말고 조각의 `doc`을 고친다. -->

효과의 GLSL이 부를 수 있는 것은 이 표준 조각뿐이다. `defineEffect`의 `uses`에 조각 id(`noise.fbm`)를 적으면 컴파일러가 그 조각과 의존 조각을 한 번씩, 의존 순서대로 셰이더에 넣는다. 조각이 선언하는 이름은 모두 그룹 이름으로 시작한다(`noise_fbm`, 상수는 `COLOR_BLEND_SCREEN`).

- **색**: 레이어 사이에는 premultiplied linear RGB가 흐른다. 그라디언트는 OKLab에서 섞고, 빛은 linear에서 더하며, sRGB 인코딩과 디더는 출력 단계가 한 번만 한다. 색 토큰은 CPU에서 OKLab으로 바뀌어 들어온다(`runtime/color.ts`).
- **좌표**: `c.uv`는 0–1(y 위쪽), `c.px`는 CSS px다. 원이 둥글어야 하면 `coord_aspect`를 쓴다.
- **해시**: 모든 난수는 정수 PCG 해시에서 나온다. `fract(sin(...))`는 컴파일러가 거부한다.
- **비용**: 조각을 픽셀마다 한 번 부르는 셰이더를 SwiftShader(verify가 쓰는 CPU 렌더러), 1280×720에서 잰 값이다. 같은 조건에서 sin 하나짜리 평평한 그라디언트(4.7ms)를 1로 둔 배수와 ms를 함께 적는다. 1이면 패스 자체 비용이라 사실상 공짜다. 비교 기준으로, T1 예산은 효과 하나 전체에 같은 렌더러에서 25ms다. 실제 GPU에서는 차이가 훨씬 작지만 순서는 대체로 같다.

## 목차

| 조각 | 무엇인가 | 비용 |
| --- | --- | ---: |
| [`coord.fit`](#coordfit) | 캔버스 uv를 종횡비가 다른 콘텐츠(이미지, 필드)의 uv로 바꾼다. | 1.2× |
| [`coord.aspect`](#coordaspect) | 가운데가 원점이고 종횡비를 보정한 좌표. 캔버스의 짧은 변이 −0.5에서 0.5까지이고, 두 축의 단위 길이가 같다. | 1.2× |
| [`coord.rotate2`](#coordrotate2) | 2D 점을 원점 기준으로 반시계 방향(y 위쪽)으로 돌린다. | 1.2× |
| [`coord.polar`](#coordpolar) | 가운데가 원점인 점을 극좌표(반지름, 각도)로 바꾸고 되돌린다. | 1.3× |
| [`coord.perspective`](#coordperspective) | 평면 원근(호모그래피). 화면의 점을 시선으로 보고, 뒤로 기울어진 평면과 만나는 점을 돌려준다. | 1× |
| [`noise.hash`](#noisehash) | 정수 PCG 해시. 같은 입력이면 어느 GPU에서든, 좌표가 아무리 커도 같은 균등 난수를 낸다. | 1.2× |
| [`noise.ign`](#noiseign) | 인터리브드 그라디언트 노이즈. 뭉침이 보이지 않는 픽셀 단위 임곗값으로, 디더와 샘플 위치 흔들기에 쓴다. | 0.8× |
| [`noise.value2`](#noisevalue2) | 5차 보간 2D value noise. 가장 싼 부드러운 노이즈이고, `noise_fbm`이 더하는 노이즈다. | 2.3× |
| [`noise.simplex2`](#noisesimplex2) | 2D simplex 노이즈. value noise보다 매끄럽고 격자 방향이 덜 보여, 흐르는 형태와 리본에 쓴다. | 2.9× |
| [`noise.perlin3`](#noiseperlin3) | 3D 그라디언트(Perlin) 노이즈. 세 번째 축을 시간으로 쓰면 2D 무늬가 미끄러지지 않고 제자리에서 변한다. | 9.2× |
| [`noise.fbm`](#noisefbm) | value noise의 프랙탈 합. 옥타브마다 주파수를 두 배로, 진폭은 `gain`배로 하고 좌표를 돌려 격자선이 겹치지 않는다. | 10.6× |
| [`noise.warp1`](#noisewarp1) | 1단 도메인 워프 f(p + amount·q(p)). | 29.9× |
| [`noise.warp2`](#noisewarp2) | 2단 도메인 워프. 물속 잉크처럼 깊게 접힌 형태. | 47.2× |
| [`noise.voronoi`](#noisevoronoi) | 주변 3×3 칸을 보는 셀룰러(Worley) 노이즈. | 13.6× |
| [`pattern.idwPoints`](#patternidwpoints) | 역거리 가중 색점. 픽셀마다 최대 8개 색의 가중 평균을 내고, 점이 가까울수록 무겁게 친다. | 3.3× |
| [`pattern.ribbon`](#patternribbon) | 사인 리본과 커튼. y = y0 + amp·sin(freq·x + phase)를 따라가는 부드러운 띠, 또는 그 선을 밑단으로 위로 사라지는 커튼. | 1.4× |
| [`pattern.polarRays`](#patternpolarrays) | 한 점에서 뻗는 빛줄기. 각도 방향의 두 물결이 서로 어긋나 빛줄기가 고르지 않아 보인다. | 2.2× |
| [`pattern.metaball`](#patternmetaball) | 메타볼 커널 (1 − d²/r²)³. 합한 뒤 임곗값을 걸면 가까운 덩어리끼리 녹아 붙는다. | 5.2× |
| [`pattern.triWarp`](#patterntriwarp) | 반복 삼각함수 워프. 단계마다 x를 y의 사인만큼, y를 x의 코사인만큼 휘고 주파수를 높인다. | 4.6× |
| [`pattern.hashCells`](#patternhashcells) | 3×3 이웃을 보는 해시 칸. 일부 칸에 무작위 점이 하나씩 있고, 점마다 크기와 반짝임이 다르다. | 11.9× |
| [`pattern.curveGlow`](#patterncurveglow) | 거리로 그리는 빛나는 선. 폭 `width`의 안티에일리어싱된 심과 1/d 헤일로. | 1.6× |
| [`sdf.circle`](#sdfcircle) | 원점이 중심인 원까지의 부호 거리. | 0.9× |
| [`sdf.ring`](#sdfring) | 반지름 r, 두께 width인 고리까지의 부호 거리. | 0.9× |
| [`sdf.arc`](#sdfarc) | 끝이 둥근 호까지의 부호 거리. 진행 고리, 게이지, 일부만 그린 외곽선. | 1.4× |
| [`sdf.box`](#sdfbox) | 축에 맞춘 직사각형까지의 정확한 부호 거리. | 1.1× |
| [`sdf.roundedBox`](#sdfroundedbox) | 모서리가 둥근 직사각형까지의 부호 거리. 모서리마다 반지름을 CSS 순서로 받는다. | 1.2× |
| [`sdf.capsule`](#sdfcapsule) | 캡슐(끝이 둥근 두꺼운 선분)까지의 부호 거리. | 1× |
| [`sdf.smin`](#sdfsmin) | 부드러운 최솟값. 두 거리의 합집합을 폭 k에 걸쳐 녹여 붙인다. | 1.1× |
| [`sdf.aastep`](#sdfaastep) | 안티에일리어싱 계단. `fwidth`로 재서 어느 배율에서든 1픽셀 폭의 부드러운 경계를 만든다. | 1.3× |
| [`sdf.capsuleTrail`](#sdfcapsuletrail) | 최대 16개 점(포인터 링버퍼, 최신이 먼저)을 잇는 꼬리까지의 거리. | 12.7× |
| [`color.oklab`](#coloroklab) | 정확한 sRGB 전달 곡선(pow 2.2 근사가 아님)으로 OKLab ↔ linear RGB ↔ sRGB를 오가고, OKLCh도 다룬다. | 1.9× |
| [`color.ramp`](#colorramp) | OKLab에서 최대 8개 정지점을 잇는 색 램프. | 5.5× |
| [`color.cosinePalette`](#colorcosinepalette) | vec3 네 개로 만드는 팔레트 a + b·cos(2π(c·t + d)). | 1.1× |
| [`color.hueRotate`](#colorhuerotate) | OKLab에서 색상을 돌린다. 밝기와 채도는 그대로라서 돌린 색도 원래만큼 밝다. | 2× |
| [`color.blend`](#colorblend) | linear RGB에서 계산하는 레이어 블렌드 8종과 source-over 합성. | 1.2× |
| [`finish.tonemap`](#finishtonemap) | 톤 매핑. 더해져서 1을 넘은 빛을 잘라내지 않고 0–1로 되돌린다. | 1.1× |
| [`finish.dither`](#finishdither) | 출력 디더. sRGB 인코딩 뒤에 인터리브드 그라디언트 노이즈를 ±0.5/255만큼 더해 8비트에서 부드러운 그라디언트에 띠가 생기지 않게 한다. | 1.1× |
| [`finish.grain`](#finishgrain) | 눈에 보이는 필름 그레인. 칸마다 난수를 내고, 대략 지각적인 공간에서 적용해 어두운 곳부터 밝은 곳까지 고르게 보인다. | 1.4× |
| [`finish.bayer`](#finishbayer) | 2×2, 4×4, 8×8 행렬의 순서 디더(Bayer) 임곗값. | 1.9× |
| [`finish.halftoneCell`](#finishhalftonecell) | 하프톤 스크린. 회전한 칸 격자에서 칸마다 중심(그곳의 톤을 샘플한다)과, 면적이 덮임 정도와 같은 점을 준다. | 1.3× |
| [`finish.vignette`](#finishvignette) | 캔버스 모양을 따르는 타원 비네트. 모서리 쪽으로 어둡게(또는 흐리게) 하는 곱셈 계수. | 1.2× |
| [`finish.edgeFade`](#finishedgefade) | 정한 가장자리 쪽으로 효과를 흐리게 사라지게 해, 캔버스가 딱 잘린 선 대신 페이지에 녹아들게 한다. | 1.1× |
| [`finish.applyReveal`](#finishapplyreveal) | 인트로 reveal(`c.reveal`, 0→1)을 적용한다. | 1.5× |
| [`composite.mipBloom`](#compositemipbloom) | 싼 블룸. 밉맵이 있는 필드를 LOD 2–5에서 네 번 읽고, 단계마다 앞 단계의 √2배로 무게를 준다(0.14, 0.20, 0.28, 0.39). | 7.1× |
| [`composite.bicubicUp`](#compositebicubicup) | 저해상도 필드를 3차 B-spline으로 부드럽게 확대한다. | 6.9× |
| [`composite.encodeHdr8`](#compositeencodehdr8) | 1을 넘는 빛을 8비트 버퍼에 x/(1+x)로 저장하고 다시 읽는다. | 1.1× |

## `coord`: 좌표

### `coord.fit`

캔버스 uv를 종횡비가 다른 콘텐츠(이미지, 필드)의 uv로 바꾼다. 늘이기, 맞추기(contain), 채우기(cover) 중 하나로.

**선언**

```glsl
const int COORD_FIT_STRETCH = 0, COORD_FIT_CONTAIN = 1, COORD_FIT_COVER = 2
vec2 coord_fit(vec2 uv, float canvasAspect, float contentAspect, int mode)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `uv` | 0–1 | 캔버스 uv. 보통 `c.uv`. |
| `canvasAspect` | > 0 | 캔버스의 너비/높이(`c.aspect`). |
| `contentAspect` | > 0 | 콘텐츠의 너비/높이. |
| `mode` | 0, 1, 2 | `COORD_FIT_STRETCH`, `COORD_FIT_CONTAIN`, `COORD_FIT_COVER` 중 하나. |

**반환** (콘텐츠 안은 0–1, contain이면 밖으로 벗어남): 가운데를 맞춘 콘텐츠 uv. contain에서는 샘플하기 전에 0–1 안에 있는지 확인한다.

**비용**: 1.2× (5.7ms). 나눗셈 1회와 곱셈·덧셈.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q = coord_fit(c.uv, c.aspect, 1.0, COORD_FIT_COVER);
  vec2 g = step(0.5, fract(q * 8.0));
  return vec4(vec3(abs(g.x - g.y)), 1.0);
}
```

**흔한 실수**

- 두 종횡비를 뒤바꾸면 커져야 할 콘텐츠가 오히려 줄어든다.
- contain에서 0–1 밖을 그대로 샘플해 가장자리 텍셀이 번진다.

### `coord.aspect`

가운데가 원점이고 종횡비를 보정한 좌표. 캔버스의 짧은 변이 −0.5에서 0.5까지이고, 두 축의 단위 길이가 같다.

**선언**

```glsl
vec2 coord_aspect(vec2 uv, float aspect)
vec2 coord_aspectInverse(vec2 p, float aspect)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `uv` | 0–1 | 캔버스 uv. |
| `aspect` | > 0 | `c.aspect`. |

**반환** (짧은 변 −0.5…0.5, 긴 변은 더 넓음): `length(p) = 0.5`인 원이 짧은 변에 닿는 좌표.

**비용**: 1.2× (5.5ms). 곱셈·덧셈.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float d = length(p);
  return vec4(vec3(1.0 - smoothstep(0.4, 0.42, d)), 1.0);
}
```

**흔한 실수**

- 원을 `c.uv - 0.5`로 그리면 정사각형이 아닌 캔버스에서 타원이 된다.
- `p`와 `c.uv`를 한 식에 섞는다. 단위가 다르다.

### `coord.rotate2`

2D 점을 원점 기준으로 반시계 방향(y 위쪽)으로 돌린다.

**선언**

```glsl
mat2 coord_rot(float a)
vec2 coord_rotate2(vec2 p, float a)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 점. 보통 가운데가 원점인 좌표(`coord_aspect`). |
| `a` | 라디안 | 각도. 양수면 반시계 방향. |

**반환** (p와 같은 길이): 돌린 점.

**비용**: 1.2× (5.5ms). sin 1회, cos 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_rotate2(coord_aspect(c.uv, c.aspect), c.time * 0.3);
  return vec4(vec3(step(0.0, p.x) * step(0.0, p.y)), 1.0);
}
```

**흔한 실수**

- `c.uv`를 바로 돌리면 가운데가 아니라 왼쪽 아래 모서리를 중심으로 돈다.
- 각도가 상수인데 루프 안에서 `coord_rot`를 만든다. 루프 밖으로 뺀다.

### `coord.polar`

가운데가 원점인 점을 극좌표(반지름, 각도)로 바꾸고 되돌린다.

**선언**

```glsl
vec2 coord_polar(vec2 p)
vec2 coord_cartesian(vec2 ra)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 가운데가 원점인 점. |

**반환** (x ≥ 0; y는 −π…π): 반지름과 각도. 각도는 음의 x축에서 π에서 −π로 건너뛴다.

**비용**: 1.3× (6.1ms). length 1회, atan 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 ra = coord_polar(coord_aspect(c.uv, c.aspect));
  float spokes = 0.5 + 0.5 * cos(ra.y * 12.0);
  return vec4(vec3(spokes * (1.0 - smoothstep(0.0, 0.5, ra.x))), 1.0);
}
```

**흔한 실수**

- 각도에 정수가 아닌 수를 곱하면 음의 x축에 이음매가 생긴다.
- 각도를 노이즈에 바로 넣으면 이음매가 선으로 보인다. 각도의 `cos`/`sin`을 넣는다.

### `coord.perspective`

평면 원근(호모그래피). 화면의 점을 시선으로 보고, 뒤로 기울어진 평면과 만나는 점을 돌려준다. 바닥, 멀어지는 격자, 입체처럼 보이는 물결에 쓴다.

**선언**

```glsl
vec3 coord_perspective(vec2 p, float tilt, float focal)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 가운데가 원점 | 가운데가 원점인 점(`coord_aspect`). 지평선은 가운데보다 위에 있다. |
| `tilt` | 0–1.5 rad | 0이면 정면, 클수록 평면이 뒤로 눕는다. |
| `focal` | 0.5–3 | `p` 단위로 잰 화면까지의 거리. 작을수록 광각이다. |

**반환** (xy 제한 없음; z는 앞쪽에서 > 0, 지평선 위에서 −1): 평면 좌표와 깊이 계수(가운데 1, 지평선으로 갈수록 커짐). 깊이로 흐리게 해 먼 쪽의 앨리어싱을 가린다.

**비용**: 1× (4.8ms). sin 1회, cos 1회, 나눗셈 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 q = coord_perspective(coord_aspect(c.uv, c.aspect), 1.1, 1.2);
  if (q.z <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 g = abs(fract(q.xy * 4.0 + vec2(0.0, c.time)) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.06 * q.z, min(g.x, g.y));
  return vec4(vec3(line / q.z), 1.0);
}
```

**흔한 실수**

- `z <= 0`을 무시하면 하늘에 평면이 뒤집혀 비친다.
- 깊이로 흐리게 하지 않고 가는 선을 그리면 지평선 근처가 반짝인다.

## `noise`: 해시와 노이즈

### `noise.hash`

정수 PCG 해시. 같은 입력이면 어느 GPU에서든, 좌표가 아무리 커도 같은 균등 난수를 낸다. 다른 노이즈는 모두 이것 위에 있다.

**선언**

```glsl
float noise_hash11(int p) / (float p)
float noise_hash21(ivec2 p) / (vec2 p)
vec2 noise_hash22(ivec2 p) / (vec2 p)
vec3 noise_hash33(ivec3 p)
uint noise_pcg(uint v); uvec2 noise_pcg2d(uvec2 v); uvec3 noise_pcg3d(uvec3 v)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 정수 오버로드는 격자 칸을 해시한다. `ivec2(floor(x))`를 넘긴다. 실수 오버로드는 비트를 그대로 해시하므로 0.5와 0.50001은 전혀 다른 값이 된다. 연속 좌표가 아니라 시드와 id에 쓴다. |

**반환** ([0, 1)): 균등 분포 난수. 성분마다 24비트.

**비용**: 1.2× (5.8ms). 정수 곱셈·덧셈과 시프트 4–8회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  ivec2 cell = ivec2(floor(c.px / 8.0));
  vec2 h = noise_hash22(cell + ivec2(int(c.seed)));
  return vec4(h, noise_hash11(int(c.seed)), 1.0);
}
```

**흔한 실수**

- `fract(sin(dot(p, k)) * 43758.5)`를 쓴다. 컴파일러가 거부하고, 모바일 GPU에서 무늬가 깨진다.
- 연속 실수(`noise_hash21(c.uv)`)를 해시한다. 픽셀마다 무관한 값이 나오고 캔버스 크기가 바뀌면 깜박인다. 좌표의 `floor`를 해시한다.
- 시드를 빼먹으면 같은 효과의 두 캔버스가 똑같아진다. 칸에 `int(c.seed)`를 더한다.

**출처**: PCG hash after Jarzynski & Olano, JCGT 9(3) 2020 (pcg, pcg2d, pcg3d); constants from M. O'Neill's PCG, Apache-2.0.

### `noise.ign`

인터리브드 그라디언트 노이즈. 뭉침이 보이지 않는 픽셀 단위 임곗값으로, 디더와 샘플 위치 흔들기에 쓴다.

**선언**

```glsl
float noise_ign(vec2 px)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `px` | 픽셀 | 장치 픽셀 좌표. `gl_FragCoord.xy`. |

**반환** ([0, 1)): 이웃 픽셀끼리 다른 임곗값.

**비용**: 0.8× (3.6ms). dot 1회, fract 2회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float t = noise_ign(gl_FragCoord.xy);
  return vec4(vec3(step(t, c.uv.x)), 1.0);
}
```

**흔한 실수**

- uv나 CSS px를 넘기면 패턴이 캔버스와 함께 커져 픽셀 단위가 아니게 된다.
- 질감으로 쓴다. 양자화로 사라지라고 만든 규칙 패턴이지 보이는 무늬가 아니다.

**출처**: Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 (the published constants).

### `noise.value2`

5차 보간 2D value noise. 가장 싼 부드러운 노이즈이고, `noise_fbm`이 더하는 노이즈다.

**선언**

```glsl
float noise_value2(vec2 p)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. 1이 격자 한 칸이다. `c.px / 80.0`이면 80px 크기의 무늬가 된다. |

**반환** (0–1): 부드러운 노이즈. 평균 0.5.

**비용**: 2.3× (11ms). 해시 4회와 5차 보간.

**의존**: [`noise.hash`](#noisehash)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float n = noise_value2(coord_aspect(c.uv, c.aspect) * 6.0 + vec2(c.time * 0.2, c.seed));
  return vec4(vec3(n), 1.0);
}
```

**흔한 실수**

- −1…1이라고 생각한다. value noise는 0–1이다. 오프셋으로 쓰려면 `n * 2.0 - 1.0`으로 가운데를 맞춘다.
- `c.uv`를 배율 없이 넣으면 캔버스 전체가 한 칸보다 작아 밋밋해 보인다.

**출처**: Value noise (random values on an integer lattice, interpolated) with the quintic fade of Ken Perlin, "Improving Noise", SIGGRAPH 2002; the construction is the textbook one, as in The Book of Shaders, ch. 11.

### `noise.simplex2`

2D simplex 노이즈. value noise보다 매끄럽고 격자 방향이 덜 보여, 흐르는 형태와 리본에 쓴다.

**선언**

```glsl
float noise_simplex2(vec2 p)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. 무늬 하나가 약 1 크기다. |

**반환** (−1…1): 부호 있는 노이즈. 평균 0.

**비용**: 2.9× (13.7ms). 해시 3회, 꼭짓점 감쇠 3회.

**의존**: [`noise.hash`](#noisehash)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float n = noise_simplex2(coord_aspect(c.uv, c.aspect) * 4.0 + vec2(0.0, c.time * 0.3));
  return vec4(vec3(n * 0.5 + 0.5), 1.0);
}
```

**흔한 실수**

- 0–1로 쓴다. 값의 절반이 음수다. 색으로 쓰려면 `n * 0.5 + 0.5`로 옮긴다.
- 시간을 두 축에 다 더하면 무늬가 대각선으로 미끄러진다. 한 축만 옮기거나, 시간을 z로 넣는 `noise_perlin3`를 쓴다.

**출처**: Simplex lattice after Ken Perlin (2001) as explained in Stefan Gustavson, "Simplex noise demystified" (2005); written for Pottery with PCG gradients, no permutation table.

### `noise.perlin3`

3D 그라디언트(Perlin) 노이즈. 세 번째 축을 시간으로 쓰면 2D 무늬가 미끄러지지 않고 제자리에서 변한다.

**선언**

```glsl
float noise_perlin3(vec3 p)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. `vec3(xy * 배율, time * 속도)`. |

**반환** (약 −1…1): 부호 있는 노이즈, 평균 0. ±0.9를 넘는 값은 드물다.

**비용**: 9.2× (42.8ms). 해시 8회와 3축 5차 보간.

**의존**: [`noise.hash`](#noisehash)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * 5.0;
  float n = noise_perlin3(vec3(p, c.time * 0.25 + c.seed));
  return vec4(vec3(n * 0.5 + 0.5), 1.0);
}
```

**흔한 실수**

- z를 정수로만 샘플한다. 격자점에서는 값이 0이라 프레임 전체가 밋밋해진다. z에 소수를 더한다.
- 2D에 쓴다. 제자리 변화가 필요 없으면 `noise_simplex2`가 더 싸다.

**출처**: Gradient noise after Ken Perlin, "Improving Noise" (SIGGRAPH 2002): quintic fade and the 12 cube-edge gradients; written for Pottery with PCG hashing.

### `noise.fbm`

value noise의 프랙탈 합. 옥타브마다 주파수를 두 배로, 진폭은 `gain`배로 하고 좌표를 돌려 격자선이 겹치지 않는다. 구름, 연기, 지형.

**선언**

```glsl
float noise_fbm(vec2 p, int octaves)
float noise_fbm(vec2 p, int octaves, float gain)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 첫 옥타브의 노이즈 공간. |
| `octaves` | 1–5 | 옥타브 수. 루프 상한은 5다. 예산은 5, coarse 포인터에서는 3. |
| `gain` | 0.3–0.7 | 옥타브마다 남기는 진폭. 기본 0.5. 클수록 거칠다. |

**반환** (0–1): 진폭 합으로 정규화. 평균 0.5, 대부분 0.2–0.8.

**비용**: 10.6× (49.4ms). value noise `octaves`회.

**의존**: [`noise.value2`](#noisevalue2)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * 3.0;
  float n = noise_fbm(p + vec2(c.time * 0.1, c.seed), 5);
  return vec4(vec3(n), 1.0);
}
```

**흔한 실수**

- 5옥타브보다 많이 요청한다. 루프는 5에서 멈추고, 픽셀보다 작은 디테일은 반짝임만 늘린다.
- 0–1 전체 대비를 기대한다. 합은 0.5 근처에 모인다. `smoothstep(0.3, 0.7, n)`으로 늘린다.
- 전체 해상도에서 픽셀마다 세 번 넘게 부른다. 그건 도메인 워프다. `noise_warp1`을 쓰거나 T2 필드에서 `noise_warp2`를 쓴다.

**출처**: fBM with per-octave rotation and detuned lacunarity after Inigo Quilez, "fBM" (iquilezles.org/articles/fbm); the rotation is a 3-4-5 triangle.

### `noise.warp1`

1단 도메인 워프 f(p + amount·q(p)). fbm 두 개가 만든 흐름으로 fbm을 밀어낸다. 마블, 액체 같은 형태. fbm 3회.

**선언**

```glsl
float noise_warp1(vec2 p, float amount, int octaves)
float noise_warp1(vec2 p, float amount, int octaves, out vec2 q)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. |
| `amount` | 0–4 | 밀어내는 거리(노이즈 단위). 1–2면 액체처럼 보인다. |
| `octaves` | 1–5 | fbm 호출(3회) 각각의 옥타브. |
| `q` | −1…1 | 출력. 워프 벡터. 색에 그대로 다시 쓸 수 있다. |

**반환** (0–1): 워프한 fbm.

**비용**: 29.9× (139.8ms). fbm 3회(5옥타브면 value noise 15회).

**의존**: [`noise.fbm`](#noisefbm)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q;
  float n = noise_warp1(coord_aspect(c.uv, c.aspect) * 2.5 + vec2(c.time * 0.05, c.seed), 1.5, 4, q);
  return vec4(n, n * 0.6 + 0.2 * q.x, 0.5 + 0.3 * q.y, 1.0);
}
```

**흔한 실수**

- 소용돌이를 늘리려고 `noise_warp1`을 두 번 겹친다. 그건 `noise_warp2`이고 T2 전용이다.
- 색을 위해 fbm을 더 계산한다. `q`를 다시 쓰면 비용이 없다.

**출처**: Domain warping after Inigo Quilez, "Domain Warping" (iquilezles.org/articles/warp), including the offset (5.2, 1.3).

### `noise.warp2`

2단 도메인 워프. 물속 잉크처럼 깊게 접힌 형태. fbm 5회라서 0.5배로 그리는 T2 필드에서만 쓴다.

**선언**

```glsl
float noise_warp2(vec2 p, float amount, int octaves)
float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. |
| `amount` | 0–4 | 두 단계 모두의 밀어내는 거리. |
| `octaves` | 1–5 | fbm 5회 각각의 옥타브. 저해상도 필드에서는 3–4면 충분하다. |
| `q, r` | −1…1 | 출력. 두 워프 벡터. 색에 쓴다. |

**반환** (0–1): 두 번 워프한 fbm.

**비용**: 47.2× (220.4ms). fbm 5회(5옥타브면 value noise 25회).

**등급**: T2 전용: T2로 선언한 효과의 저해상도 필드에서만 부르고, 전체 해상도에서는 부르지 않는다.

**의존**: [`noise.fbm`](#noisefbm)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q, r;
  float n = noise_warp2(coord_aspect(c.uv, c.aspect) * 2.0 + vec2(c.time * 0.04, c.seed), 2.0, 4, q, r);
  return vec4(n, 0.5 + 0.4 * r.x, 0.5 + 0.4 * length(q) - 0.2, 1.0);
}
```

**흔한 실수**

- T1 효과에서 전체 해상도로 쓴다. SwiftShader에서 이것 하나만으로 T1 예산의 몇 배가 든다(비용 참고). 효과를 T2로 선언한다.
- 필드 안에 그레인이나 잔디테일을 넣는다. 필드는 확대되어 흐려진다. 그레인은 위에 있는 전체 해상도 pointwise 레이어에 둔다.

**출처**: Two-level domain warping after Inigo Quilez, "Domain Warping" (iquilezles.org/articles/warp), including the offsets.

### `noise.voronoi`

주변 3×3 칸을 보는 셀룰러(Worley) 노이즈. 가장 가까운 점과 두 번째로 가까운 점까지의 거리, 가장 가까운 칸의 id를 준다. 세포, 커스틱, 깨진 유리.

**선언**

```glsl
vec3 noise_voronoi(vec2 p, float jitter, float phase)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 노이즈 공간. 1마다 칸 하나. |
| `jitter` | 0–1 | 0은 정사각 격자, 1은 완전히 불규칙. |
| `phase` | 제한 없음 | 점이 칸 안에서 움직인다. 시간을 넘긴다. |

**반환** (x 0–0.9, y ≥ x, z 0–1): x: 가장 가까운 점까지 거리(F1). y: 두 번째 점까지(F2, 3×3 창 가장자리에서는 근사). z: 가장 가까운 칸의 난수 id. `y - x`로 칸 경계를 그린다.

**비용**: 13.6× (63.6ms). 해시 9회, sin 9쌍.

**의존**: [`noise.hash`](#noisehash)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 v = noise_voronoi(coord_aspect(c.uv, c.aspect) * 6.0, 1.0, c.time * 0.5);
  float edge = smoothstep(0.0, 0.08, v.y - v.x);
  return vec4(vec3(v.z * edge), 1.0);
}
```

**흔한 실수**

- F2를 정확하다고 본다. jitter가 1이면 진짜 두 번째 점이 창 밖에 있을 수 있다. 경계선에는 충분하지만 측정에는 맞지 않는다.
- `y - x`에 `step`으로 경계를 그리면 계단이 진다. 폭을 준 `smoothstep`이나 `sdf_aastep`을 쓴다.

**출처**: Cellular noise after Steven Worley, "A Cellular Texture Basis Function" (SIGGRAPH 1996).

## `pattern`: 패턴 생성기

### `pattern.idwPoints`

역거리 가중 색점. 픽셀마다 최대 8개 색의 가중 평균을 내고, 점이 가까울수록 무겁게 친다. 메시 그라디언트의 핵심. 효과가 점마다 루프를 돌며 `pattern_idwPoint`를 더하고, `pattern_idwBlend`가 그 합을 나눈다.

**선언**

```glsl
vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power)
vec3 pattern_idwBlend(vec4 sum)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 픽셀. 점과 같은 공간(보통 `coord_aspect`). |
| `point` | 제한 없음 | 점 하나의 위치. 보통 CPU(`cpu` 단계)에서 프레임마다 한 번 움직이고 uniform 배열에서 읽는다. |
| `value` | OKLab | 그 점의 색. 섞인 색이 탁해지지 않도록 OKLab으로 넘기고, 결과를 `color_oklabToLinear`로 바꾼다. |
| `power` | 1–6 | 감쇠. 2는 부드럽고, 3.5가 흔한 메시 룩, 6이면 거의 딱딱한 칸이다. |
| `sum` | xyz 가중한 값, w 가중치 | 모든 점의 `pattern_idwPoint` 결과를 더한 값. |

**반환** (values 범위 안): `pattern_idwPoint`: 점 하나의 (가중치 × 값, 가중치). `pattern_idwBlend`: 가중 평균. 값과 같은 공간.

**비용**: 3.3× (15.5ms). 점마다 pow 1회, 나눗셈 1회. 섞을 때 나눗셈 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 2.399 + c.time * 0.2;
    vec2 point = 0.35 * vec2(cos(a), sin(a * 1.3));
    vec3 color = vec3(0.7, 0.15 * cos(float(i) * 1.7), 0.15 * sin(float(i) * 1.7));
    sum += pattern_idwPoint(p, point, color, 3.5);
  }
  return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);
}
```

**흔한 실수**

- sRGB나 linear 색을 평균한다. 중간색이 회색이나 탁한 색이 된다. OKLab으로 평균한다.
- 셰이더 안에서 노이즈로 점을 움직인다. 프레임마다 한 번이면 될 값을 픽셀마다 계산한다. `cpu`에서 움직인다.
- 점이나 색을 지역 배열로 옮기거나 배열을 보조 함수에 넘긴다. GLSL은 배열 인자를 호출할 때마다, 픽셀마다 복사한다(SwiftShader 실측, 점 4개: 같은 그림이 기준의 9배가 아니라 17배). 루프 안에서 uniform 배열을 바로 인덱싱한다.

### `pattern.ribbon`

사인 리본과 커튼. y = y0 + amp·sin(freq·x + phase)를 따라가는 부드러운 띠, 또는 그 선을 밑단으로 위로 사라지는 커튼. 오로라, 물결, 흐르는 선.

**선언**

```glsl
float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width)
float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 점. 밑단을 불규칙하게 하려면 먼저 `p.x`를 노이즈로 흔든다. |
| `y0, amp` | p 단위 | 중심선과 물결 높이. |
| `freq, phase` | 단위당 라디안, 라디안 | 물결 주파수와 위상. `phase`로 움직인다. |
| `width` | > 0 | 리본이 사라지는 반폭. |
| `height` | > 0 | 커튼이 밑단 위로 뻗는 높이. |

**반환** (0–1): 덮임 정도. 리본은 선 위에서, 커튼은 밑단 바로 위에서 가장 밝다.

**비용**: 1.4× (6.5ms). sin 1회, cos 1회, inversesqrt 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float wobble = 0.15 * noise_simplex2(vec2(p.x * 1.5, c.time * 0.2));
  float body = pattern_curtain(vec2(p.x + wobble, p.y), -0.15, 0.08, 4.0, c.time, 0.5);
  float line = pattern_ribbon(p, 0.2, 0.05, 6.0, -c.time * 1.3, 0.03);
  return vec4(vec3(0.1, 0.8, 0.5) * body + vec3(0.6, 0.4, 1.0) * line, 1.0);
}
```

**흔한 실수**

- 세로 거리만 재면 기울기가 큰 곳에서 리본이 가늘어진다. 이 조각은 이미 기울기로 나눈다. 되돌리지 않는다.
- 레이어 하나에 리본을 4개보다 많이 쌓는다. 하나마다 픽셀당 sin과 cos가 든다. 상한 8인 루프에 넣고 개수를 적게 둔다.

### `pattern.polarRays`

한 점에서 뻗는 빛줄기. 각도 방향의 두 물결이 서로 어긋나 빛줄기가 고르지 않아 보인다. 반지름 감쇠를 곱하면 갓 레이(god rays)가 된다.

**선언**

```glsl
float pattern_polarRays(vec2 p, vec2 origin, float count, float sharpness, float phase)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p, origin` | 제한 없음 | 점과 광원 위치. 같은 공간. |
| `count` | 2–40 | 한 바퀴의 빛줄기 수. 이음매가 없도록 내림한다. |
| `sharpness` | 1–16 | 클수록 빛줄기가 가늘다. |
| `phase` | 라디안 | 빛줄기를 돌린다. 천천히 움직인다. |

**반환** (0–1): 각도에 따른 빛줄기 세기.

**비용**: 2.2× (10.4ms). atan 1회, cos 2회, pow 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 o = vec2(0.0, 0.6);
  float rays = pattern_polarRays(p, o, 14.0, 4.0, c.time * 0.3);
  float fall = exp(-2.5 * length(p - o));
  return vec4(vec3(1.0, 0.9, 0.7) * rays * fall, 1.0);
}
```

**흔한 실수**

- 반지름 감쇠를 빼면 빛줄기가 모서리까지 같은 세기로 뻗어 바람개비처럼 보인다.
- 빛줄기를 알파 덮기로 합친다. 빛은 더해진다. linear RGB에서 `blend="add"`나 `screen`을 쓴다.

### `pattern.metaball`

메타볼 커널 (1 − d²/r²)³. 합한 뒤 임곗값을 걸면 가까운 덩어리끼리 녹아 붙는다.

**선언**

```glsl
float pattern_metaball(vec2 p, vec2 center, float radius)
float pattern_metaballs(vec2 p, vec3 balls[8], int count)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `center, radius` | p 단위; radius > 0 | 공 하나. 반지름 밖에서는 커널이 0이다. |
| `balls` | xy 중심, z 반지름 | 최대 8개의 공. 보통 `cpu`에서 움직인다. |
| `count` | 1–8 | 쓰는 공의 수. |

**반환** (≥ 0): 필드 값. 공 하나만 있으면 중심에서 1이다. 0.3–0.5 근처에서 임곗값을 건다.

**비용**: 5.2× (24.4ms). 공마다 dot 1회와 세제곱.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec3 balls[8];
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 1.7 + c.time * (0.3 + 0.05 * float(i));
    balls[i] = vec3(0.3 * cos(a), 0.25 * sin(a * 1.4), 0.18);
  }
  float f = pattern_metaballs(p, balls, 6);
  float inside = sdf_aastep(0.4, f);
  return vec4(vec3(inside), 1.0);
}
```

**흔한 실수**

- `step`으로 임곗값을 걸면 윤곽이 계단진다. `sdf_aastep(threshold, field)`를 쓴다.
- 필드를 거리로 다룬다. 거리가 아니다. 두께가 일정한 외곽선이 필요하면 진짜 SDF와 `sdf_smin`을 쓴다.

### `pattern.triWarp`

반복 삼각함수 워프. 단계마다 x를 y의 사인만큼, y를 x의 코사인만큼 휘고 주파수를 높인다. 실크, 리퀴드 크롬, 접힌 천.

**선언**

```glsl
vec2 pattern_triWarp(vec2 p, int detail, float t)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 약 −3…3 | 점. 배율이 주름 크기를 정한다. |
| `detail` | 1–8 | 워프 단계 수. 4–6이면 실크. 루프 상한은 8. |
| `t` | 제한 없음 | 시간. |

**반환** (p 근처): 휜 점. 사인, 램프, 팔레트에 넣는다.

**비용**: 4.6× (21.6ms). `detail` × (sin 1회, cos 1회).

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 q = pattern_triWarp(coord_aspect(c.uv, c.aspect) * 3.0, 6, c.time * 0.4);
  float v = 0.5 + 0.5 * sin(q.x + q.y);
  return vec4(color_cosinePalette(v, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.1, 0.2)), 1.0);
}
```

**흔한 실수**

- 큰 배율(p가 ±10 밖)로 쓰면 높은 단계가 노이즈처럼 앨리어싱된다. 대신 `detail`을 낮춘다.
- `detail`을 바꿔도 같은 모양일 거라 생각한다. 단계마다 모양 자체가 바뀐다.

### `pattern.hashCells`

3×3 이웃을 보는 해시 칸. 일부 칸에 무작위 점이 하나씩 있고, 점마다 크기와 반짝임이 다르다. 별밭, 반짝이, 먼지. 배율 두 개를 겹치면 시차가 생긴다.

**선언**

```glsl
vec2 pattern_hashCells(vec2 p, float density, float size, float phase)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 칸 공간. 1이 한 칸. |
| `density` | 0–1 | 점이 있는 칸의 비율. |
| `size` | 0.02–0.4 | 칸 단위 점 반지름. 점은 픽셀보다 작아지지 않는다. |
| `phase` | 제한 없음 | 반짝임. 시간을 넘긴다. |

**반환** (x 0–1, y 0–1): x: 이 픽셀에서 가장 밝은 점의 밝기. y: 그 점의 난수 id(색을 입힐 때).

**비용**: 11.9× (55.7ms). 해시 9회, length 9회, sin 9회.

**의존**: [`noise.hash`](#noisehash)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 far = pattern_hashCells(p * 40.0 + vec2(c.time * 0.5, 0.0), 0.35, 0.12, c.time * 2.0);
  vec2 near = pattern_hashCells(p * 14.0 + vec2(c.time * 1.5, 0.0), 0.2, 0.08, c.time * 3.0);
  float light = far.x * 0.6 + near.x;
  return vec4(vec3(light) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.8), near.y), 1.0);
}
```

**흔한 실수**

- 균일하지 않은 분기 안에서 부른다. 안에서 `fwidth`를 쓰므로 결과가 정의되지 않는다. 분기 밖에서 부르고 결과만 분기에서 쓴다.
- 크기를 0.5보다 크게 준다. 점이 3×3 창에 잘려 네모난 가장자리가 보인다.

### `pattern.curveGlow`

거리로 그리는 빛나는 선. 폭 `width`의 안티에일리어싱된 심과 1/d 헤일로. `pattern_sineDist`가 사인 곡선까지의 거리를 주고, 다른 SDF도 쓸 수 있다. 네온 선, 실.

**선언**

```glsl
float pattern_sineDist(vec2 p, float amp, float freq, float phase)
float pattern_curveGlow(float d, float width, float glow)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `d` | 부호 거리 | 곡선까지의 거리. 단위는 자유. |
| `width` | > 0, d와 같은 단위 | 심의 두께. |
| `glow` | 0–2 | 헤일로 세기. 0이면 그냥 선. |

**반환** (0 … 1 + glow): 빛의 양. 심 근처에서 1을 넘는다. linear에서 더하고 톤맵한다.

**비용**: 1.6× (7.4ms). fwidth 1회, smoothstep 1회, 나눗셈 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec3 light = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float d = pattern_sineDist(p - vec2(0.0, 0.08 * k - 0.12), 0.1, 5.0 + k, c.time + k);
    light += pattern_curveGlow(d, 0.006, 0.3) * vec3(0.3 + 0.2 * k, 0.5, 1.0 - 0.2 * k);
  }
  return vec4(finish_reinhard(light), 1.0);
}
```

**흔한 실수**

- 픽셀마다 곡선 수십 개를 그린다. 비용은 곡선 수 × 픽셀 수다. 8개 이하로 두거나 T2 필드에서 그린다.
- 더하기 전에 1로 자른다. 선이 겹치는 곳에서 헤일로가 쌓이지 못한다.

## `sdf`: 부호 거리와 안티에일리어싱

### `sdf.circle`

원점이 중심인 원까지의 부호 거리.

**선언**

```glsl
float sdf_circle(vec2 p, float r)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 중심 기준의 점(`p - center`). |
| `r` | ≥ 0 | 반지름. p와 같은 단위. |

**반환** (≥ −r): 안쪽은 음수, 경계에서 0.

**비용**: 0.9× (4.3ms). length 1회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_circle(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y));
}
```

**흔한 실수**

- shape 레이어에 uv를 쓴다. shape 레이어는 CSS px 단위 거리를 돌려주므로 `c.px`와 `c.res`로 `p`를 만든다.
- 원을 늘이려고 p에 배율을 곱한다. 결과가 더는 거리가 아니어서 가장자리가 고르지 않게 흐려진다.

### `sdf.ring`

반지름 r, 두께 width인 고리까지의 부호 거리.

**선언**

```glsl
float sdf_ring(vec2 p, float r, float width)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 중심 기준의 점. |
| `r` | ≥ 0 | 고리 가운데 선의 반지름. |
| `width` | ≥ 0 | 두께. |

**반환** (≥ −width/2): 띠 안쪽은 음수.

**비용**: 0.9× (4.3ms). length 1회, abs 1회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_ring(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 12.0);
}
```

**흔한 실수**

- `max(circle(r1), -circle(r0))`로 고리를 만든다. 바깥에서 정확한 거리가 아니다. 이 조각을 쓴다.
- `width`를 반폭으로 생각한다. 전체 두께다.

### `sdf.arc`

끝이 둥근 호까지의 부호 거리. 진행 고리, 게이지, 일부만 그린 외곽선.

**선언**

```glsl
float sdf_arc(vec2 p, float r, float width, float dir, float aperture)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 중심 기준의 점. |
| `r, width` | ≥ 0 | 가운데 선의 반지름과 두께. |
| `dir` | 라디안 | 호 가운데의 방향. +x에서 반시계 방향. |
| `aperture` | 0–π | 호 각도의 절반. π면 온전한 고리다. |

**반환** (≥ −width/2): 선 안쪽은 음수.

**비용**: 1.4× (6.7ms). 회전 1회, sin/cos 1쌍, length 1회.

**의존**: [`coord.rotate2`](#coordrotate2)

**예** (`shape`)

```glsl
float effect(Ctx c) {
  float t = fract(c.time * 0.2);
  return sdf_arc(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 10.0, 1.5708 - 3.14159 * t, 3.14159 * t);
}
```

**흔한 실수**

- 전체 각도를 `aperture`로 넘긴다. 호가 두 배로 길어진다.
- 12시에서 시작하는 진행 고리를 `dir = π/2`로 그린다. 가운데가 12시에 있어 양쪽으로 자란다. `dir = π/2 − aperture`로 둔다.

### `sdf.box`

축에 맞춘 직사각형까지의 정확한 부호 거리.

**선언**

```glsl
float sdf_box(vec2 p, vec2 halfSize)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 중심 기준의 점. |
| `halfSize` | ≥ 0 | 너비와 높이의 절반. |

**반환** (≥ −min(halfSize)): 안쪽은 음수. 모서리 근처를 포함해 바깥에서 정확하다.

**비용**: 1.1× (4.9ms). length 1회, max/min 몇 회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_box(c.px - 0.5 * c.res, vec2(0.3, 0.2) * c.res);
}
```

**흔한 실수**

- 전체 크기를 넘기면 상자가 두 배가 된다.
- `halfSize`를 돌려서 상자를 돌린다. 대신 `p`를 돌린다(`coord_rotate2(p, -angle)`).

### `sdf.roundedBox`

모서리가 둥근 직사각형까지의 부호 거리. 모서리마다 반지름을 CSS 순서로 받는다. `c.px`로 만들면 요소의 `border-radius`와 맞는다.

**선언**

```glsl
float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii)
float sdf_roundedBox(vec2 p, vec2 halfSize, float radius)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `p` | 제한 없음 | 중심 기준의 점. y는 위쪽. |
| `halfSize` | ≥ 0 | 너비와 높이의 절반. |
| `radii` | 0 … min(halfSize) | CSS처럼 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. 상자 크기로 잘린다. |

**반환** (≥ −min(halfSize)): 안쪽은 음수.

**비용**: 1.2× (5.4ms). 선택 2회, length 1회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  return sdf_roundedBox(c.px - 0.5 * c.res, 0.5 * c.res - 24.0, vec4(32.0, 32.0, 8.0, 8.0));
}
```

**흔한 실수**

- IQ의 모서리 순서(x 오른쪽 위, y 오른쪽 아래, z 왼쪽 위, w 왼쪽 아래)를 쓴다. Pottery는 CSS 순서다.
- `c.px`의 y가 위쪽인 것을 잊는다. y를 직접 뒤집으면 위아래 반지름이 바뀐다.

### `sdf.capsule`

캡슐(끝이 둥근 두꺼운 선분)까지의 부호 거리. `sdf_segment`는 가장 가까운 점이 선분의 어디에 있는지도 돌려준다.

**선언**

```glsl
float sdf_capsule(vec2 p, vec2 a, vec2 b, float r)
vec2 sdf_segment(vec2 p, vec2 a, vec2 b)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `a, b` | 제한 없음 | 양 끝점. 두 점이 같으면 원이 된다. |
| `r` | ≥ 0 | 반지름(두께의 절반). |

**반환** (캡슐 ≥ −r; 선분: x ≥ 0, y 0–1): 캡슐: 안쪽은 음수. 선분: (거리, a = 0에서 b = 1까지의 위치).

**비용**: 1× (4.9ms). dot 2회, length 1회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 a = c.res * vec2(0.25, 0.4);
  vec2 b = c.res * vec2(0.75, 0.6);
  return sdf_capsule(c.px, a, b, 18.0);
}
```

**흔한 실수**

- 꺾은선을 캡슐 여러 개의 `+`로 그린다. 합집합은 합이 아니라 `min`이다.
- 선분 밖에서 `r`을 보간해 두께를 줄인다. `sdf_segment(...).y`로 선분 위치에 맞는 반지름을 고른다.

### `sdf.smin`

부드러운 최솟값. 두 거리의 합집합을 폭 k에 걸쳐 녹여 붙인다. `sdf_smin2`는 a의 색에 b의 색을 얼마나 섞을지도 돌려준다.

**선언**

```glsl
float sdf_smin(float a, float b, float k)
vec2 sdf_smin2(float a, float b, float k)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `a, b` | 거리 | 같은 단위의 두 부호 거리. |
| `k` | ≥ 0, a·b와 같은 단위 | 이음매를 둥글리는 정도. 두 거리가 같은 곳에서 합집합이 k만큼 자라고, 두 거리의 차가 4k보다 작은 곳에서 섞인다. 0이면 그냥 `min`. |

**반환** (≤ min(a, b)): smin: 섞인 거리. smin2.y: 0이면 a의 색, 1이면 b의 색.

**비용**: 1.1× (4.9ms). 곱셈·덧셈 몇 회.

**의존**: 없음

**예** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 p = c.px - 0.5 * c.res;
  float r = 0.15 * min(c.res.x, c.res.y);
  float a = sdf_circle(p - vec2(-0.6 * r + 0.5 * r * sin(c.time), 0.0), r);
  float b = sdf_circle(p - vec2(0.6 * r, 0.0), r);
  return sdf_smin(a, b, 0.4 * r);
}
```

**흔한 실수**

- 도형이 셋 이상이어도 순서가 상관없다고 생각한다. 2차 smin은 결합 법칙이 성립하지 않는다. 정해진 순서로 섞는다.
- k를 거리와 다른 단위(uv와 px)로 준다. 섞임이 사라지거나 전부를 삼킨다.

**출처**: Quadratic smooth minimum with k normalized to the blend width, after Inigo Quilez, "smooth minimum" (iquilezles.org/articles/smin).

### `sdf.aastep`

안티에일리어싱 계단. `fwidth`로 재서 어느 배율에서든 1픽셀 폭의 부드러운 경계를 만든다. `sdf_fill`/`sdf_stroke`는 거리를 덮임 정도로 바꾸고, 거리가 이미 픽셀 단위면 `sdf_fillPx`가 미분 없이 한다.

**선언**

```glsl
float sdf_aastep(float edge, float x)
float sdf_fill(float d)
float sdf_stroke(float d, float width)
float sdf_fillPx(float dpx)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `edge, x` | 제한 없음 | 임곗값과 값. 거리, 노이즈, 메타볼 합 등 매끄러운 필드면 된다. |
| `d` | 부호 거리 | 안쪽이 음수. |
| `dpx` | 장치 px | 이미 장치 픽셀 단위인 거리. |

**반환** (0–1): 덮임 정도. 경계 아래는 0, 위는 1(fill은 안쪽이 1).

**비용**: 1.3× (6ms). fwidth 1회, smoothstep 1회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  float d = sdf_circle(coord_aspect(c.uv, c.aspect), 0.35);
  float ring = sdf_stroke(d, 0.02);
  return vec4(vec3(0.15) + vec3(0.6, 0.7, 1.0) * sdf_fill(d) * 0.4 + vec3(ring), 1.0);
}
```

**흔한 실수**

- 이웃 픽셀끼리 결과가 다른 `if` 안에서 부른다. 거기서는 `fwidth`가 정의되지 않아 경계가 블록으로 깨진다. 먼저 계산하고 나중에 분기한다.
- `step`을 쓴다. 딱딱한 경계는 계단이 지고, 효과 캔버스는 MSAA가 꺼져 있다.
- 뒤집으려고 b > a인 `smoothstep(b, a, x)`를 쓴다. GLSL에서는 정의되지 않는다. `1.0 - smoothstep(a, b, x)`를 쓴다.

### `sdf.capsuleTrail`

최대 16개 점(포인터 링버퍼, 최신이 먼저)을 잇는 꼬리까지의 거리. 머리 반지름에서 꼬리 반지름으로 가늘어진다.

**선언**

```glsl
float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `points` | 제한 없음 | 최신 점이 먼저. 런타임의 포인터 트레일이 채운다. |
| `count` | 1–16 | 쓰는 점의 수. 1이면 원을 그린다. |
| `headRadius, tailRadius` | ≥ 0 | 가장 새 점과 가장 오래된 점의 반지름. |

**반환** (부호 거리): 꼬리 안쪽은 음수. count가 0이면 1e9.

**비용**: 12.7× (59.4ms). 선분 거리 `count − 1`회(최대 15).

**의존**: [`sdf.capsule`](#sdfcapsule)

**예** (`shape`)

```glsl
float effect(Ctx c) {
  vec2 pts[16];
  for (int i = 0; i < 16; i++) {
    float t = c.time - float(i) * 0.05;
    pts[i] = 0.5 * c.res + 0.3 * c.res * vec2(cos(t * 1.3), sin(t * 2.1));
  }
  return sdf_capsuleTrail(c.px, pts, 16, 24.0, 2.0);
}
```

**흔한 실수**

- 가장 오래된 점을 먼저 넣는다. 꼬리가 반대로 가늘어진다.
- 프레임마다 점을 기록한다. 60fps에서 16개는 0.25초 분량이다. 움직인 거리 기준으로 기록한다.

## `color`: 색

### `color.oklab`

정확한 sRGB 전달 곡선(pow 2.2 근사가 아님)으로 OKLab ↔ linear RGB ↔ sRGB를 오가고, OKLCh도 다룬다. 그라디언트는 OKLab에서 섞고, 빛은 linear에서 더하고, sRGB 인코딩은 마지막에 한다.

**선언**

```glsl
float|vec3 color_srgbToLinear(c); float|vec3 color_linearToSrgb(c)
vec3 color_linearToOklab(vec3 rgb); vec3 color_oklabToLinear(vec3 lab)
vec3 color_srgbToOklab(vec3 srgb); vec3 color_oklabToSrgb(vec3 lab)
vec3 color_oklabToOklch(vec3 lab); vec3 color_oklchToOklab(vec3 lch)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `rgb / srgb` | 0–1 (linear는 1을 넘을 수 있음) | linear 값은 1을 넘을 수 있다. `color_linearToSrgb`는 음수를 0으로 자른다. |
| `lab` | L 0–1, a/b 약 −0.4…0.4 | OKLab: 밝기와 두 대립 축. |
| `lch` | L 0–1, C 0–0.4, h 라디안 | OKLCh: 밝기, 채도, 색상각. |

**반환** (매개변수 참고): 왕복 변환은 8비트 sRGB에서 1/255 안에서 일치한다.

**비용**: 1.9× (8.9ms). 3×3 행렬 2회와 세제곱근(또는 세제곱) 3회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 a = color_srgbToOklab(vec3(1.0, 0.35, 0.2));
  vec3 b = color_srgbToOklab(vec3(0.2, 0.4, 1.0));
  vec3 lab = mix(a, b, c.uv.x);
  return vec4(color_oklabToLinear(lab), 1.0);
}
```

**흔한 실수**

- `effect`에서 sRGB를 돌려준다. 레이어 사이에서는 linear RGB가 흐르고, sRGB 인코딩은 출력 단계에서 한 번만 한다. 두 번 하면 색이 바랜다.
- CPU에서 색상각을 펴지 않고 OKLCh에서 섞는다. 그라디언트가 색상환을 먼 쪽으로 돈다.
- `pow(c, 2.2)`를 쓴다. 어두운 톤이 CSS보다 더 어둡게 나온다.

**출처**: OKLab by Björn Ottosson, "A perceptual color space for image processing" (2020; the matrices are the published definition, code offered as public domain/MIT). sRGB curves from IEC 61966-2-1.

### `color.ramp`

OKLab에서 최대 8개 정지점을 잇는 색 램프. 부드럽게 또는 계단으로. `color_rampLch`는 CPU에서 색상각을 편 OKLCh 정지점을 보간해, 무지개가 채도를 잃지 않는다.

**선언**

```glsl
vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped)
vec3 color_rampLch(float t, vec4 stops[8], int count)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `t` | 0–1 | 램프 위의 위치. 첫 정지점보다 작으면 첫 색이다. |
| `stops` | xyz 색, w 위치 | OKLab(`color_rampLch`는 편 색상각을 라디안으로 담은 OKLCh). 위치는 오름차순. |
| `count` | 1–8 | 쓰는 정지점 수. |
| `stepped` | bool | 다음 정지점까지 같은 색을 유지한다. 포스터화한 띠. |

**반환** (OKLab): `color_oklabToLinear`로 바꾼다.

**비용**: 5.5× (25.6ms). 구간 비교 최대 7회와 mix 1회.

**의존**: [`color.oklab`](#coloroklab)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec4 stops[8];
  stops[0] = vec4(color_srgbToOklab(vec3(0.05, 0.02, 0.2)), 0.0);
  stops[1] = vec4(color_srgbToOklab(vec3(0.9, 0.2, 0.4)), 0.5);
  stops[2] = vec4(color_srgbToOklab(vec3(1.0, 0.85, 0.4)), 1.0);
  float t = noise_fbm(coord_aspect(c.uv, c.aspect) * 3.0 + c.time * 0.05, 4);
  vec3 lab = color_ramp(smoothstep(0.25, 0.75, t), stops, 3, c.uv.x > 0.5);
  return vec4(color_oklabToLinear(lab), 1.0);
}
```

**흔한 실수**

- 위치를 순서 없이 넘긴다. 뒤쪽 구간이 건너뛰어지고 색이 튄다.
- 계단 램프가 안티에일리어싱될 거라 생각한다. 띠 경계가 계단진다. 입력을 흐리거나 두 번 조회한 뒤 `sdf_aastep`으로 부드럽게 한다.

### `color.cosinePalette`

vec3 네 개로 만드는 팔레트 a + b·cos(2π(c·t + d)). 숫자 12개로 매끄러운 팔레트 하나가 나온다. 무지갯빛과 생성형 룩에 좋다.

**선언**

```glsl
vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `t` | 제한 없음 | 위치. 팔레트는 1/c마다 반복된다. |
| `a, b` | 0–1 | 밝기(오프셋)와 대비(진폭). |
| `c, d` | 0–2, 0–1 | 채널별 주파수와 위상. |

**반환** (a ± b): 공개된 팔레트처럼 화면(sRGB 인코딩) 값이다. 섞기 전에 `color_srgbToLinear`로 디코딩한다. 0–1 밖의 값도 나올 수 있다.

**비용**: 1.1× (5ms). cos 3회.

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 srgb = color_cosinePalette(c.uv.x + c.time * 0.1, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.33, 0.67));
  return vec4(color_srgbToLinear(clamp(srgb, 0.0, 1.0)), 1.0);
}
```

**흔한 실수**

- 디자인 토큰을 무시한다. 코사인 팔레트에는 토큰 색이 없다. 강조에만 쓰거나 a와 b를 토큰 색에서 만든다.
- 결과를 linear로 다룬다. 화면 값으로 설계된 것이라 그대로 빛으로 쓰면 너무 어둡다.

**출처**: Cosine palettes after Inigo Quilez, "palettes" (iquilezles.org/articles/palettes).

### `color.hueRotate`

OKLab에서 색상을 돌린다. 밝기와 채도는 그대로라서 돌린 색도 원래만큼 밝다.

**선언**

```glsl
vec3 color_hueRotate(vec3 lab, float angle)
vec3 color_hueRotateLinear(vec3 rgb, float angle)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `lab / rgb` | OKLab / linear RGB | 색. |
| `angle` | 라디안 | 회전량. 2π가 한 바퀴. |

**반환** (입력과 같은 공간): 돌린 색. linear 결과는 sRGB 색역을 조금 벗어날 수 있다.

**비용**: 2× (9.4ms). sin/cos 1쌍(linear 형태는 변환 2회 추가).

**의존**: [`color.oklab`](#coloroklab)

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec3 rgb = below.a > 0.0 ? below.rgb / below.a : vec3(0.0);
  return vec4(color_hueRotateLinear(rgb, c.time) * below.a, below.a);
}
```

**흔한 실수**

- premultiplied 색을 그대로 돌린다. 먼저 알파로 나누지 않으면 어두운 가장자리의 색상이 다르게 변한다.
- 회색을 돌리고 색이 나오길 기대한다. 채도가 0이면 돌릴 색상이 없다.

### `color.blend`

linear RGB에서 계산하는 레이어 블렌드 8종과 source-over 합성. `color_blend`는 premultiplied 색(레이어 사이를 흐르는 형태)을 받고 돌려주며, 각 모드는 W3C 합성 명세처럼 straight 색에 적용한다.

**선언**

```glsl
const int COLOR_BLEND_NORMAL = 0, MULTIPLY = 1, SCREEN = 2, OVERLAY = 3, SOFT_LIGHT = 4, ADD = 5, DIFFERENCE = 6, COLOR = 7
vec4 color_blend(vec4 below, vec4 above, int mode)
vec3 color_blendMode(vec3 cb, vec3 cs, int mode)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `below, above` | premultiplied linear RGBA | 아래(배경)와 위(원본). |
| `cb, cs` | straight linear RGB | `color_blendMode`용: 모드 함수 B(cb, cs)만. |
| `mode` | 0–7 | `COLOR_BLEND_*` 상수 중 하나. 상수를 넘기면 GLSL 컴파일러가 나머지 분기를 없앤다. |

**반환** (premultiplied; add는 1을 넘을 수 있음): screen, overlay, soft-light는 입력을 0–1로 자른다(공식이 그 범위를 전제한다). multiply, add, difference는 HDR 값을 유지한다. `color`는 배경의 OKLab 밝기를 두고 원본의 색상과 채도를 가져온다. CSS의 luma 기반 모드를 지각적으로 바꾼 것이다.

**비용**: 1.2× (5.7ms). 나눗셈 2회, 모드 계산(`color`는 변환 2회), mix 1회.

**의존**: [`color.oklab`](#coloroklab)

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec4 above = vec4(vec3(0.9, 0.5, 0.2) * 0.8, 0.8);
  int mode = int(floor(c.uv.x * 8.0));
  return color_blend(below, above, mode);
}
```

**흔한 실수**

- sRGB 값으로 섞는다. sRGB에서 screen과 add를 하면 빛이 너무 세고 중간톤이 탁해진다. linear에서 섞는다.
- `color_blend`에 premultiplied가 아닌 straight 색을 넘긴다. 반투명 가장자리에 어두운 테두리가 생긴다.
- `color`가 CSS `mix-blend-mode: color`와 똑같길 기대한다. Pottery는 OKLab 밝기를 유지해 보이는 느낌에 더 가깝다.

**출처**: Separable blend formulas from the W3C Compositing and Blending Level 1 specification.

## `finish`: 마무리

### `finish.tonemap`

톤 매핑. 더해져서 1을 넘은 빛을 잘라내지 않고 0–1로 되돌린다. Reinhard가 가장 부드럽고, tanh는 중간톤 대비를 더 남기며, ACES는 어두운 쪽이 완만한 필름 느낌이다.

**선언**

```glsl
vec3 finish_reinhard(vec3 x)
vec3 finish_tanh(vec3 x)
vec3 finish_aces(vec3 x)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `x` | linear, ≥ 0 | linear 빛. 먼저 노출값을 곱한다. |

**반환** (0–1 linear): 여전히 linear다. sRGB 인코딩은 출력 단계에서 한다.

**비용**: 1.1× (5ms). 나눗셈 1회(Reinhard), tanh 1회, 또는 유리 다항식(ACES).

**의존**: 없음

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 light = vec3(4.0, 2.2, 1.0) * exp(-6.0 * length(coord_aspect(c.uv, c.aspect)));
  float third = floor(c.uv.x * 3.0);
  vec3 mapped = third < 1.0 ? finish_reinhard(light) : third < 2.0 ? finish_tanh(light) : finish_aces(light);
  return vec4(mapped, 1.0);
}
```

**흔한 실수**

- 레이어마다 톤 매핑한다. 빛을 다 더한 뒤 한 번만 한다. 그렇지 않으면 밝게 겹친 곳이 납작해진다.
- sRGB 값에 톤 매핑한다. 중간톤에 곡선이 두 번 걸린다.

**출처**: ACES filmic fit by Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve" (2016, published constants).

### `finish.dither`

출력 디더. sRGB 인코딩 뒤에 인터리브드 그라디언트 노이즈를 ±0.5/255만큼 더해 8비트에서 부드러운 그라디언트에 띠가 생기지 않게 한다. 컴파일러가 모든 프로그램의 마지막 줄에 넣으므로, 직접 부르는 것은 8비트 중간 버퍼에 쓸 때뿐이다.

**선언**

```glsl
vec3 finish_dither(vec3 c, vec2 fragCoord)
vec4 finish_dither(vec4 premultiplied, vec2 fragCoord)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `c` | 0–1 (인코딩된 값) | 곧 8비트로 양자화될 값(sRGB 또는 `x/(1+x)` 인코딩). |
| `fragCoord` | 장치 px | `gl_FragCoord.xy`. |

**반환** (c ± 0.5/255): 디더한 값. premultiplied 형태는 디더에 알파를 곱해 투명한 픽셀이 투명하게 남는다.

**비용**: 1.1× (4.9ms). IGN 1회.

**의존**: [`noise.ign`](#noiseign)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec3 lin = vec3(0.02, 0.03, 0.06) * (1.0 - c.uv.y);
  vec3 srgb = color_linearToSrgb(lin);
  srgb = finish_dither(srgb, gl_FragCoord.xy);
  return vec4(color_srgbToLinear(srgb), 1.0);
}
```

**흔한 실수**

- linear 값에 디더한다. linear의 ±0.5/255는 어두운 곳에서는 너무 크고 밝은 곳에서는 보이지 않는다. 인코딩한 값에 디더한다.
- 그레인으로 쓴다. 디더는 보이지 않아야 한다. 보이는 질감은 `finish_grain`을 쓴다.

### `finish.grain`

눈에 보이는 필름 그레인. 칸마다 난수를 내고, 대략 지각적인 공간에서 적용해 어두운 곳부터 밝은 곳까지 고르게 보인다. 시드를 초당 24번쯤 바꾸면 움직이는 그레인이 된다.

**선언**

```glsl
float finish_grain(vec2 px, float size, float seed)
vec3 finish_applyGrain(vec3 linear, float grain, float amount)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `px` | 장치 px | `gl_FragCoord.xy`. 그레인이 픽셀 크기를 유지한다. |
| `size` | 1–4 | 장치 픽셀 단위의 그레인 칸 크기. |
| `seed` | 정수 | 무늬를 바꾼다. `floor(c.time * 24.0)`이면 움직인다. |
| `amount` | 0–0.15 | 세기. 0.04–0.08이면 필름처럼 보인다. |

**반환** (그레인 −0.5…0.5; 색은 linear): 그레인 값과, 그레인을 적용한 색.

**비용**: 1.4× (6.6ms). 해시 1회, 제곱근 2회.

**의존**: [`noise.hash`](#noisehash)

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float g = finish_grain(gl_FragCoord.xy, 1.5, floor(c.time * 24.0) + c.seed);
  return vec4(finish_applyGrain(below.rgb, g, 0.06), below.a);
}
```

**흔한 실수**

- 그레인을 T2 필드 안에 넣는다. 확대되어 흐릿한 얼룩이 된다. 그레인은 전체 해상도 pointwise 레이어에 둔다.
- 시드에 `c.time`을 그대로 넣는다. 60fps로 매 프레임 바뀌면 필름이 아니라 지직거림으로 보인다.

### `finish.bayer`

2×2, 4×4, 8×8 행렬의 순서 디더(Bayer) 임곗값. 값과 비교하면 무늬가 보이는 레트로 2색 룩이 된다.

**선언**

```glsl
float finish_bayer(vec2 px, int size)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `px` | 픽셀 | 픽셀 좌표. 굵은 픽셀을 원하면 칸 크기로 나눈다. |
| `size` | 2, 4, 8 | 행렬 크기. |

**반환** ((0, 1)): 임곗값 (i + 0.5) / size². 이웃끼리 가장 다르게 퍼져 있다.

**비용**: 1.9× (8.9ms). 비트 섞기 최대 3단계.

**의존**: 없음

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec2 cell = floor(gl_FragCoord.xy / 3.0);
  float lum = dot(color_linearToSrgb(below.rgb), vec3(0.2126, 0.7152, 0.0722));
  float on = step(finish_bayer(cell, 8), lum);
  return vec4(mix(vec3(0.02, 0.02, 0.05), vec3(0.6, 1.0, 0.7), on), 1.0);
}
```

**흔한 실수**

- linear 휘도와 비교한다. 무늬가 너무 어둡게 보인다. sRGB(지각) 값으로 비교한다.
- 2배 화면에서 CSS px로 굵은 픽셀을 만든다. 칸이 의도의 절반이 된다. 장치 px(`gl_FragCoord`)를 쓴다.

**출처**: Ordered dithering after Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures" (1973).

### `finish.halftoneCell`

하프톤 스크린. 회전한 칸 격자에서 칸마다 중심(그곳의 톤을 샘플한다)과, 면적이 덮임 정도와 같은 점을 준다. 인쇄물과 만화 룩. 채널마다 각도가 다른 스크린을 쓰면 CMYK가 된다.

**선언**

```glsl
vec4 finish_halftoneCell(vec2 px, float size, float angle)
float finish_halftoneDot(vec2 local, float coverage)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `px` | 픽셀 | 픽셀 좌표(`c.px` 또는 `gl_FragCoord.xy`). |
| `size` | 4–40 | px 단위의 칸 크기. |
| `angle` | 라디안 | 스크린 각도. 15°, 75°, 0°, 45°가 고전적인 CMYK 조합이다. |
| `coverage` | 0–1 | 칸에서 잉크가 차지하는 비율. 종이 위 어두운 점이라면 1 − 밝기. |

**반환** (칸: xy −0.5…0.5, zw px; 점 0–1): 칸: 칸 안의 위치와 px 단위의 칸 중심. 점: 안티에일리어싱된 잉크 덮임.

**비용**: 1.3× (5.9ms). 회전 2회, sqrt 1회, aastep 1회.

**의존**: [`coord.rotate2`](#coordrotate2), [`sdf.aastep`](#sdfaastep)

**예** (`generator`)

```glsl
vec4 effect(Ctx c) {
  vec4 cell = finish_halftoneCell(c.px, 10.0, 0.26);
  float tone = noise_fbm(cell.zw / c.res.y * 3.0, 3);
  float ink = finish_halftoneDot(cell.xy, 1.0 - tone);
  return vec4(mix(vec3(0.96, 0.94, 0.9), vec3(0.1, 0.1, 0.2), ink), 1.0);
}
```

**흔한 실수**

- 칸 중심이 아니라 픽셀에서 톤을 샘플한다. 점 가장자리가 이미지를 따라 들쭉날쭉해진다.
- 덮임 정도로 반지름을 선형으로 정한다. 중간 회색이 너무 밝게 나온다. 이 조각은 반지름이 아니라 면적을 맞춘다.

### `finish.vignette`

캔버스 모양을 따르는 타원 비네트. 모서리 쪽으로 어둡게(또는 흐리게) 하는 곱셈 계수.

**선언**

```glsl
float finish_vignette(vec2 uv, float radius, float softness)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `uv` | 0–1 | 캔버스 uv. |
| `radius` | 0–1.5 | 어두워지기 시작하는 곳. 1이면 변의 가운데, 1.41이면 모서리에 닿는다. |
| `softness` | > 0 | 감쇠 폭. |

**반환** (0–1): 가운데는 1, radius + softness 밖은 0.

**비용**: 1.2× (5.5ms). length 1회, smoothstep 1회.

**의존**: 없음

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float v = finish_vignette(c.uv, 0.6, 0.8);
  return vec4(below.rgb * mix(0.35, 1.0, v), below.a);
}
```

**흔한 실수**

- 그대로 0까지 곱한다. 밝은 테마에서 모서리가 새까매진다. `mix(0.35, 1.0, v)`처럼 바닥값을 둔다.
- premultiplied 색에서 rgb는 두고 알파에만 곱한다. 네 채널을 함께 곱한다.

### `finish.edgeFade`

정한 가장자리 쪽으로 효과를 흐리게 사라지게 해, 캔버스가 딱 잘린 선 대신 페이지에 녹아들게 한다.

**선언**

```glsl
float finish_edgeFade(vec2 uv, vec4 widths)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `uv` | 0–1 | 캔버스 uv. |
| `widths` | 각각 0–0.5 | CSS 순서(위, 오른쪽, 아래, 왼쪽)의 가장자리별 흐림 폭. 0이면 그 가장자리는 딱딱하게 남는다. |

**반환** (0–1): premultiplied 색에 곱하는 계수.

**비용**: 1.1× (5.2ms). smoothstep 4회.

**의존**: 없음

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  return below * finish_edgeFade(c.uv, vec4(0.0, 0.0, 0.3, 0.0));
}
```

**흔한 실수**

- rgb만 흐리게 한다. 캔버스가 여전히 페이지를 가린다. premultiplied 색이면 알파도 곱한다.
- 아주 넓은 캔버스에서 uv로 흐린다. 양옆의 흐림이 위쪽보다 훨씬 넓어 보인다. 폭을 종횡비로 보정한다.

### `finish.applyReveal`

인트로 reveal(`c.reveal`, 0→1)을 적용한다. 서서히 나타나기, 가운데서 커지기, 아래에서 차오르기 중 하나이고 경계는 부드럽다. `reveal`을 선언한 generator에는 컴파일러가 부른다. 다른 종류나 `reveal: "none"`인 generator에서는 직접 부른다.

**선언**

```glsl
const int FINISH_REVEAL_NONE = 0, ALPHA = 1, RADIUS = 2, HEIGHT = 3
vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `premultiplied` | premultiplied RGBA | 레이어의 색. |
| `reveal` | 0–1 | `c.reveal`. 런타임이 이미 이징을 적용했다. |
| `mode` | 0–3 | `defineEffect`의 `reveal`과 같다. none, alpha, radius, height. |
| `uv, aspect` | 0–1, > 0 | `c.uv`, `c.aspect`. |

**반환** (premultiplied RGBA): 0이면 완전히 숨고, 1이면 그대로다.

**비용**: 1.5× (6.9ms). 최대 length 1회, smoothstep 1회.

**의존**: [`coord.aspect`](#coordaspect)

**예** (`pointwise`)

```glsl
vec4 effect(Ctx c, vec4 below) {
  float r = fract(c.time * 0.25);
  return finish_applyReveal(below, r, FINISH_REVEAL_RADIUS, c.uv, c.aspect);
}
```

**흔한 실수**

- `reveal`을 선언한 generator에서 부른다. 컴파일러가 이미 적용하므로, 거기서 `c.reveal`을 읽으면 컴파일 오류다.
- `c.reveal`에 이징을 또 건다. 런타임이 이미 했으므로 두 번 하면 시작이 굼떠진다.
- rgb만 드러낸다. 숨은 부분이 여전히 뒤의 페이지를 가린다. 네 채널을 모두 곱한다(이 조각은 그렇게 한다).

## `composite`: 패스 사이 합성

### `composite.mipBloom`

싼 블룸. 밉맵이 있는 필드를 LOD 2–5에서 네 번 읽고, 단계마다 앞 단계의 √2배로 무게를 준다(0.14, 0.20, 0.28, 0.39). 블러 패스가 없다. 필드에는 밉맵이 있어야 하는데, 런타임은 효과 자신의 코드가 `textureLod`를 부를 때만 gather의 입력에 밉맵을 만든다.

**선언**

```glsl
vec3 composite_mipBloom(sampler2D field, vec2 uv)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `field` | 밉맵, linear 필터링 | gather의 `below`. 아래 레이어를 캔버스 해상도로 그린 것이다(런타임에 gather용 절반 해상도 입력은 없다). 여기서 LOD 2–5는 폭 4–32 디바이스 px의 블러다. 카탈로그의 `bloom`은 한 단계 위인 LOD 3–6을 읽어, 절반 해상도 필드의 2–5와 같은 거리까지 번지게 한다. |
| `uv` | 0–1 | 캔버스 uv. |

**반환** (linear, ≥ 0): 글로우. 톤 매핑 전에 선명한 이미지 위에 (세기를 곱해) 더한다.

**비용**: 7.1× (33.3ms). 텍스처 읽기 4회.

**등급**: T2: 밉맵 입력은 패스가 하나 더 들고, 아래 레이어가 바뀌는 프레임마다 밉맵을 다시 만든다. SwiftShader 1280×720에서 전체 해상도 float 텍스처의 밉맵이 기준의 약 10배, 밉 체인 읽기 하나가 5–6배다.

**의존**: 없음

**예** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  vec3 sharp = textureLod(below, c.uv, 0.0).rgb;
  vec3 glow = composite_mipBloom(below, c.uv);
  return vec4(finish_reinhard(sharp + 1.5 * glow), 1.0);
}
```

**흔한 실수**

- 이 조각만 호출한다. 컴파일러는 효과 자신의 코드에서 `textureLod`를 찾아 `below`에 밉맵을 주고, 조각 안의 호출은 보지 못한다. 밉맵이 없으면 모든 LOD가 0레벨을 읽어 블룸이 그냥 밝은 복사본이 된다. 선명한 이미지를 `textureLod(below, c.uv, 0.0)`로 읽는다.
- 이미지 전체를 블룸한다. 모든 것이 빛나고 대비가 떨어진다. gather는 밉맵을 만들기 전에 입력에 임곗값을 걸 수 없으므로, `bloom`처럼 이 조각이 돌려준 글로우에 임곗값을 건다.

**출처**: Bloom from a chain of downsampled levels after Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014. The weights are Pottery's own rule (a factor of √2 per level, normalized).

### `composite.bicubicUp`

저해상도 필드를 3차 B-spline으로 부드럽게 확대한다. 쌍선형 읽기 4회로 끝난다. 0.5배나 0.35배 필드를 캔버스 크기로 늘여도 계단도 링잉도 없다.

**선언**

```glsl
vec4 composite_bicubicUp(sampler2D tex, vec2 uv)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `tex` | linear 필터링 | 저해상도 필드. LINEAR 필터링이어야 한다. 밉맵이 있어도 0레벨을 읽는다. |
| `uv` | 0–1 | 캔버스 uv. |

**반환** (필드 값의 범위 안): 필터링한 값. 필드보다 살짝 부드럽고, 더 선명해지지는 않는다.

**비용**: 6.9× (32.1ms). 텍스처 읽기 4회와 가중치 계산.

**의존**: 없음

**예** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  return composite_bicubicUp(below, c.uv);
}
```

**흔한 실수**

- NEAREST 텍스처를 샘플한다. 네 번의 읽기가 텍셀 하나로 뭉쳐 계단이 진다.
- 전체 해상도 입력에 쓴다. 흐려지기만 한다. 1배에서는 그냥 `texture`가 맞다.

**출처**: Written from the published method: cubic B-spline filtering in four bilinear reads, Sigg & Hadwiger, "Fast Third-Order Texture Filtering", GPU Gems 2, ch. 20 (2005); the same pairing of weights is described by Ruijters, ter Haar Romeny & Suetens, "Efficient GPU-Based Texture Interpolation using Uniform B-Splines", Journal of Graphics Tools 13(4), 2008. The weights are the uniform cubic B-spline's basis functions; no code was taken from either.

### `composite.encodeHdr8`

1을 넘는 빛을 8비트 버퍼에 x/(1+x)로 저장하고 다시 읽는다. float 렌더 타깃이 없을 때의 대안이다.

**선언**

```glsl
vec4 composite_encodeHdr8(vec4 c)
vec4 composite_decodeHdr8(vec4 e)
```

| 매개변수 | 범위 | 뜻 |
| --- | --- | --- |
| `c` | linear, ≥ 0 | 저장할 빛. 알파는 그대로 지난다. |
| `e` | 0–1 | 8비트 버퍼에서 읽은 값. |

**반환** (인코딩 0–1; 디코딩 0–249): decode는 249(인코딩 0.996)에서 멈춰, 완전한 흰 텍셀이 무한대가 되지 않는다.

**비용**: 1.1× (5.3ms). 나눗셈 1회.

**의존**: 없음

**예** (`gather`)

```glsl
vec4 effect(Ctx c, sampler2D below) {
  vec4 hdr = composite_decodeHdr8(texture(below, c.uv));
  return composite_encodeHdr8(hdr * 1.2);
}
```

**흔한 실수**

- 디더 없이 인코딩한 값을 쓴다. x/(1+x)의 8비트는 어두운 곳에서 띠가 생긴다. 쓰기 전에 디더(`finish_dither`)한다.
- 인코딩한 버퍼를 필터링하거나 밉맵한 뒤 디코딩한다. 인코딩 값의 평균은 평균의 인코딩보다 어둡다.

## 이름으로 조각 찾기

| GLSL 이름 | 조각 |
| --- | --- |
| `color_blend` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_ADD` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_COLOR` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_DIFFERENCE` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_MULTIPLY` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_NORMAL` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_OVERLAY` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_SCREEN` | [`color.blend`](#colorblend) |
| `COLOR_BLEND_SOFT_LIGHT` | [`color.blend`](#colorblend) |
| `color_blendMode` | [`color.blend`](#colorblend) |
| `color_cosinePalette` | [`color.cosinePalette`](#colorcosinepalette) |
| `color_hueRotate` | [`color.hueRotate`](#colorhuerotate) |
| `color_hueRotateLinear` | [`color.hueRotate`](#colorhuerotate) |
| `COLOR_LINEAR_TO_LMS` | [`color.oklab`](#coloroklab) |
| `color_linearToOklab` | [`color.oklab`](#coloroklab) |
| `color_linearToSrgb` | [`color.oklab`](#coloroklab) |
| `COLOR_LMS_TO_LINEAR` | [`color.oklab`](#coloroklab) |
| `COLOR_LMS_TO_OKLAB` | [`color.oklab`](#coloroklab) |
| `COLOR_OKLAB_TO_LMS` | [`color.oklab`](#coloroklab) |
| `color_oklabToLinear` | [`color.oklab`](#coloroklab) |
| `color_oklabToOklch` | [`color.oklab`](#coloroklab) |
| `color_oklabToSrgb` | [`color.oklab`](#coloroklab) |
| `color_oklchToOklab` | [`color.oklab`](#coloroklab) |
| `color_ramp` | [`color.ramp`](#colorramp) |
| `color_rampLch` | [`color.ramp`](#colorramp) |
| `color_srgbToLinear` | [`color.oklab`](#coloroklab) |
| `color_srgbToOklab` | [`color.oklab`](#coloroklab) |
| `composite_bicubicUp` | [`composite.bicubicUp`](#compositebicubicup) |
| `composite_decodeHdr8` | [`composite.encodeHdr8`](#compositeencodehdr8) |
| `composite_encodeHdr8` | [`composite.encodeHdr8`](#compositeencodehdr8) |
| `composite_mipBloom` | [`composite.mipBloom`](#compositemipbloom) |
| `coord_aspect` | [`coord.aspect`](#coordaspect) |
| `coord_aspectInverse` | [`coord.aspect`](#coordaspect) |
| `coord_cartesian` | [`coord.polar`](#coordpolar) |
| `coord_fit` | [`coord.fit`](#coordfit) |
| `COORD_FIT_CONTAIN` | [`coord.fit`](#coordfit) |
| `COORD_FIT_COVER` | [`coord.fit`](#coordfit) |
| `COORD_FIT_STRETCH` | [`coord.fit`](#coordfit) |
| `coord_perspective` | [`coord.perspective`](#coordperspective) |
| `coord_polar` | [`coord.polar`](#coordpolar) |
| `coord_rot` | [`coord.rotate2`](#coordrotate2) |
| `coord_rotate2` | [`coord.rotate2`](#coordrotate2) |
| `finish_aces` | [`finish.tonemap`](#finishtonemap) |
| `finish_applyGrain` | [`finish.grain`](#finishgrain) |
| `finish_applyReveal` | [`finish.applyReveal`](#finishapplyreveal) |
| `finish_bayer` | [`finish.bayer`](#finishbayer) |
| `finish_dither` | [`finish.dither`](#finishdither) |
| `finish_edgeFade` | [`finish.edgeFade`](#finishedgefade) |
| `finish_grain` | [`finish.grain`](#finishgrain) |
| `finish_halftoneCell` | [`finish.halftoneCell`](#finishhalftonecell) |
| `finish_halftoneDot` | [`finish.halftoneCell`](#finishhalftonecell) |
| `finish_reinhard` | [`finish.tonemap`](#finishtonemap) |
| `FINISH_REVEAL_ALPHA` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_HEIGHT` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_NONE` | [`finish.applyReveal`](#finishapplyreveal) |
| `FINISH_REVEAL_RADIUS` | [`finish.applyReveal`](#finishapplyreveal) |
| `finish_tanh` | [`finish.tonemap`](#finishtonemap) |
| `finish_vignette` | [`finish.vignette`](#finishvignette) |
| `noise_fbm` | [`noise.fbm`](#noisefbm) |
| `NOISE_FBM_ROT` | [`noise.fbm`](#noisefbm) |
| `noise_hash11` | [`noise.hash`](#noisehash) |
| `noise_hash21` | [`noise.hash`](#noisehash) |
| `noise_hash22` | [`noise.hash`](#noisehash) |
| `noise_hash33` | [`noise.hash`](#noisehash) |
| `noise_ign` | [`noise.ign`](#noiseign) |
| `noise_pcg` | [`noise.hash`](#noisehash) |
| `noise_pcg2d` | [`noise.hash`](#noisehash) |
| `noise_pcg3d` | [`noise.hash`](#noisehash) |
| `NOISE_PERLIN_GRADS` | [`noise.perlin3`](#noiseperlin3) |
| `noise_perlin3` | [`noise.perlin3`](#noiseperlin3) |
| `noise_perlinCorner` | [`noise.perlin3`](#noiseperlin3) |
| `NOISE_SIMPLEX_GRADS` | [`noise.simplex2`](#noisesimplex2) |
| `noise_simplex2` | [`noise.simplex2`](#noisesimplex2) |
| `noise_simplexCorner` | [`noise.simplex2`](#noisesimplex2) |
| `noise_unorm` | [`noise.hash`](#noisehash) |
| `noise_value2` | [`noise.value2`](#noisevalue2) |
| `noise_voronoi` | [`noise.voronoi`](#noisevoronoi) |
| `noise_warp1` | [`noise.warp1`](#noisewarp1) |
| `noise_warp2` | [`noise.warp2`](#noisewarp2) |
| `pattern_curtain` | [`pattern.ribbon`](#patternribbon) |
| `pattern_curveGlow` | [`pattern.curveGlow`](#patterncurveglow) |
| `pattern_hashCells` | [`pattern.hashCells`](#patternhashcells) |
| `pattern_idwBlend` | [`pattern.idwPoints`](#patternidwpoints) |
| `pattern_idwPoint` | [`pattern.idwPoints`](#patternidwpoints) |
| `pattern_metaball` | [`pattern.metaball`](#patternmetaball) |
| `pattern_metaballs` | [`pattern.metaball`](#patternmetaball) |
| `pattern_polarRays` | [`pattern.polarRays`](#patternpolarrays) |
| `pattern_ribbon` | [`pattern.ribbon`](#patternribbon) |
| `pattern_sineDist` | [`pattern.curveGlow`](#patterncurveglow) |
| `pattern_triWarp` | [`pattern.triWarp`](#patterntriwarp) |
| `sdf_aastep` | [`sdf.aastep`](#sdfaastep) |
| `sdf_arc` | [`sdf.arc`](#sdfarc) |
| `sdf_box` | [`sdf.box`](#sdfbox) |
| `sdf_capsule` | [`sdf.capsule`](#sdfcapsule) |
| `sdf_capsuleTrail` | [`sdf.capsuleTrail`](#sdfcapsuletrail) |
| `sdf_circle` | [`sdf.circle`](#sdfcircle) |
| `sdf_fill` | [`sdf.aastep`](#sdfaastep) |
| `sdf_fillPx` | [`sdf.aastep`](#sdfaastep) |
| `sdf_ring` | [`sdf.ring`](#sdfring) |
| `sdf_roundedBox` | [`sdf.roundedBox`](#sdfroundedbox) |
| `sdf_segment` | [`sdf.capsule`](#sdfcapsule) |
| `sdf_smin` | [`sdf.smin`](#sdfsmin) |
| `sdf_smin2` | [`sdf.smin`](#sdfsmin) |
| `sdf_stroke` | [`sdf.aastep`](#sdfaastep) |
