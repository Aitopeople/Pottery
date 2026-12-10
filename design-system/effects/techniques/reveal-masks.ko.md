# 리빌 마스크

진행도에 따라 자라는 거리 필드로 아래를 가리거나 드러낸다. 원형 와이프, 가장자리 와이프, 디졸브.

## 그리는 것

페이지가 스크롤되거나 인트로가 재생되면서 커지는 구멍으로 콘텐츠(또는 다른 이펙트)가 나타난다. 가운데서 열리는 원, 한쪽
가장자리에서 닦아 내는 와이프, 너덜너덜한 디졸브.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **스크롤 리빌 히어로**이고, 같은
진행도로 `ripple`을 움직인다. 카탈로그의 `reveal`이 이 기법으로 만들어졌다.

## 원리

구멍의 부호 거리 필드를 고른다. 점 둘레의 원, 와이프용 직선, [`sdf-ops`](sdf-ops.ko.md)의 아무 SDF나 된다. 진행도에 따라
그 가장자리를 옮긴다. 원의 반지름을 키우고, 직선을 민다. 그다음 거리를 부드러운 가장자리의 커버리지로 바꿔 아래 레이어에
곱한다(프리멀티플라이드 네 채널 모두에 곱해야 가려진 부분이 페이지를 막지 않는다). 가장자리를 내기 전에 거리에 노이즈를
더하면, 가장자리는 제자리에 있고 모양만 부서지는 디졸브가 된다. 노이즈를 거리와 같은 단위로 더하면 가장자리 폭이
일정하게 유지된다. 시작과 끝을 정확히 맞춘다. 노이즈와 부드러움이 얼마든 진행도 0에서는 아무것도 보이지 않고 1에서는
모두 보여야 한다. 범위를 그 크기만큼 넓혀 두면 된다. 런타임이 이미 `intro`에 이징을 걸고 `scroll`을 매핑하므로, 마스크는
진행도를 선형으로 쓴다.

## 스케치

`pointwise` · `T1` · 아래 패스에 합쳐진다

```ts
defineEffect({
  name: "reveal-masks-sketch",
  kind: "pointwise",
  tier: "T1",
  description: { en: "A circle opening with a dissolving edge", ko: "가장자리가 녹아드는 원형 열림" },
  props: {
    progress: { type: "number", default: 0.55, range: [0, 1], bindable: ["scroll", "intro"] },
    softness: { type: "number", default: 0.02, range: [0, 0.2] },
    ragged: { type: "number", default: 0.12, range: [0, 0.4] },
  },
  uses: ["coord.aspect", "sdf.circle", "noise.fbm"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // 노이즈와 부드러움만큼 범위를 넓혀, 0은 모두 가리고 1은 모두 보이게 한다.
  float pad = 0.5 * p_ragged + p_softness;
  float corner = 0.5 * length(vec2(max(c.aspect, 1.0 / c.aspect), 1.0));
  float radius = mix(-pad, corner + pad, p_progress);
  // 구멍의 거리 필드(와이프면 p.x로, 또는 아무 SDF로 바꾼다). 같은 단위의 노이즈로 부순다.
  float d = sdf_circle(p, radius) + p_ragged * (noise_fbm(p * 6.0 + c.seed, 3) - 0.5);
  // 부드러운 가장자리. 1픽셀보다 좁아지지 않는다.
  float w = max(p_softness, fwidth(d));
  float shown = 1.0 - smoothstep(-w, w, d);
  // 프리멀티플라이드 네 채널 모두에 곱한다. 가려진 부분이 페이지를 막으면 안 된다.
  return below * shown;
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `progress` | 0–1 | 마스크가 열린 정도. 바인딩으로 묶는다. `{ bind: "scroll", scene: "hero", to: [0, 1] }` 또는 `{ bind: "intro", to: [0, 1] }`. |
| `softness` | 0–0.2 | 짧은 변 단위의 가장자리 폭. 0이면 1픽셀, 0.05면 비네트처럼 부드러운 가장자리다. |
| `ragged` | 0–0.4 | 거리에 더하는 노이즈. 0이면 깔끔한 원, 0.1–0.2면 디졸브, 0.3을 넘으면 섬이 생긴다. |
| 모양 | 아무 SDF | 스케치는 원이다. `p.x - edge`는 왼쪽에서 와이프하고, `sdf_roundedBox`는 패널을 연다. |

## 비용

실측(아래에 배경 레이어를 깐 캔버스 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **9.2×**. 원과 가장자리가
1× 정도, 3옥타브 fbm 디졸브가 6× 정도다. 노이즈 없는 깔끔한 모양은 거의 공짜다. 포인트와이즈 레이어는 아래 셰이더에
합쳐지므로 마스크가 패스를 늘리지 않는다.

- 깔끔한 와이프면 fbm을 빼고, 거친 디졸브면 `noise_value2` 한 옥타브를 쓴다.
- 진행도가 1에 머물게 되면(인트로가 끝난 뒤) 레이어를 숨겨(`visible={false}`) 비용을 없앤다.

## 흔한 실수

- **진행도에 이징을 또 건다.** 런타임이 이미 `intro`에 이징을 걸고, 스크롤 바인딩에는 자체 `ease`가 있다. 두 번 걸면
  시작이 굼뜨다.
- **rgb에만 곱한다.** 가려진 부분이 알파로 여전히 페이지를 덮는다. 네 채널 모두에 곱한다.
- **범위가 양 끝에 닿지 않는다.** 범위를 넓히지 않으면 너덜한 노이즈가 0에서 티끌을, 1에서 구멍을 남기고, 넓은
  캔버스에서는 원이 구석까지 닿지 못한다.
- **가장자리에 `step`.** 계단처럼 깨지고, 마스크가 움직이면 가장자리가 기어가듯 떨린다. 폭이 적어도 `fwidth(d)`인
  부드러운 가장자리를 쓴다.
- **`cpu`에서 프레임레이트에 따라 달라지는 이징.** 프레임마다 `p += (target − p) * 0.1`은 60fps에서 두 배로 빠르다.
  바인딩을 쓰거나, `frame.dt`로 `1 − exp(−dt/τ)`를 쓴다.
- **노이즈를 움직인다.** 노이즈가 시간에 따라 움직이는 디졸브는 가장자리가 끓는다. 노이즈는 (시드로) 고정하고 문턱값만
  움직인다.
- **스크롤에 인트로 리빌을 쓴다.** `finish_applyReveal`은 이펙트가 선언한 인트로 리빌(`c.reveal`)을 적용한다. 스크롤로
  움직이거나 모양을 따로 정한 리빌은 여기처럼 별도 레이어다.

## 조합

- 어떤 생성기 위에든 얹는다. 리빌은 포인트와이즈 레이어라 아래와 한 패스로 합쳐진다.
- `ripple` 워프에 같은 `progress` 바인딩을 걸면 **스크롤 리빌 히어로**다.
- `d`를 거리로 넘겨 [`curve-glow`](curve-glow.ko.md)로 구멍에 밝은 테두리를 그린다.
- 구멍이 글자나 로고면 대신 도형 레이어로 마스크한다(다른 레이어에 `mask`).

## 출처

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- The Book of Shaders, "Shapes": https://thebookofshaders.com/07/
- W3C, "CSS Masking Module Level 1"(레이어가 따르는 마스크 의미): https://www.w3.org/TR/css-masking-1/
