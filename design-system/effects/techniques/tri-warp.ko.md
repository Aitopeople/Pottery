# 반복 삼각함수 워프

좌표를 서로의 사인으로 거듭 휜다. 실크, 새틴, 액체 크롬, 접힌 천.

## 그리는 것

천이나 녹은 금속처럼 서로 위로 미끄러지는 매끄럽고 윤기 나는 주름이다. 능선에 빛이 걸린다.
[룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는 **실크·크롬**의 생성기다.
카탈로그의 `silk`가 이 기법으로 만들어졌다.

## 원리

한 점에서 시작해 몇 번 되풀이한다. `x`를 `y`의 사인만큼 밀고, 이어서 `y`를 새 `x`의 코사인만큼 민다. 단계마다
주파수는 높이고 진폭은 줄인다. 네 번에서 여섯 번쯤 거치면 평면이 길고 둥근 주름으로 접힌다. 결과의 사인을
읽으면 주름을 따라 오르내리는 높이가 나온다. 룩은 그 높이를 표면처럼 음영 처리하는 데서 나온다. 기울기가 법선을
주고, 빛 방향과 테두리 항(Fresnel처럼 비스듬한 각도에서 더 밝다)이 주름에 윤기를 준다. 여기서 기울기는 공짜다.
GPU는 어떤 값이든 화면 공간 도함수 `dFdx`/`dFdy`를 이미 계산하므로, 워프를 더 계산할 필요가 없다. 좌표 자체의
도함수로 나누어, 캔버스 크기에 따라 굴곡이 바뀌지 않게 한다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "tri-warp-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Silk folds shaded with a derivative normal", ko: "도함수 법선으로 음영을 준 실크 주름" },
  props: {
    colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary"], min: 2, max: 2 },
    scale: { type: "number", default: 3, range: [1, 6] },
    detail: { type: "int", default: 5, range: [1, 8] },
    relief: { type: "number", default: 0.25, range: [0.05, 1] },
    sheen: { type: "number", default: 0.6, range: [0, 2] },
    speed: { type: "number", default: 0.3, range: [0, 1.5] },
  },
  uses: ["coord.aspect", "coord.rotate2", "pattern.triWarp", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_rotate2(coord_aspect(c.uv, c.aspect), 0.4) * p_scale;
  vec2 q = pattern_triWarp(p, p_detail, c.time * p_speed);
  float h = 0.5 + 0.5 * sin(q.x + q.y);
  // 화면 공간 도함수에서 p 단위당 기울기를 얻는다. 그래서 굴곡이 캔버스 크기에 좌우되지 않는다.
  float unit = length(vec2(dFdx(p.x), dFdy(p.x)));
  vec2 slope = vec2(dFdx(h), dFdy(h)) / max(unit, 1e-6);
  vec3 n = normalize(vec3(-slope * p_relief, 1.0));
  float diffuse = clamp(dot(n, normalize(vec3(-0.4, 0.5, 0.8))), 0.0, 1.0);
  // 표면이 보는 사람에게서 돌아설수록 밝다: Fresnel 같은 테두리.
  float rim = pow(1.0 - n.z, 2.0);
  vec3 base = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, h));
  vec3 rgb = base * (0.3 + 0.7 * diffuse) + rim * p_sheen;
  return vec4(finish_aces(rgb), 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `scale` | 1–6 | 주름 크기. 2–4가 실크, 6이면 구겨진 포일이다. |
| `detail` | 1–8 | 워프 단계. 1–2는 잔잔한 물결, 4–6은 실크, 8은 산만하다. 단계마다 세밀함만이 아니라 모양이 바뀐다. |
| `relief` | 0.05–1 | 음영의 높이. 낮으면 새틴, 높으면 골이 어두운 깊은 주름이다. |
| `sheen` | 0–2 | 테두리 하이라이트. 0이면 무광 천, 0.5–1은 실크, 1.5 이상은 크롬이다(차가운 팔레트와 짝짓는다). |
| `speed` | 0–1.5 | 주름의 흐름. 0.2–0.4는 바람에 날리는 천처럼 보인다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **7.1×**. `pattern.triWarp`는 6단계에
4.6×이고(단계마다 sin 1회, cos 1회), 도함수 법선은 거의 들지 않는다. T1이다.

- 단계를 줄이면 비용은 그에 비례해 준다. 대개 4면 충분하다.
- 유한 차분 법선(워프 3회 계산)이면 비용이 세 배가 된다. 도함수 기법이 그것을 피한다.
- 카탈로그의 `silk`는 스튜디오 램프를 더하고도 T1이다(전체 해상도에서 약 10배). 자체 블룸은 없다. T2 비용은 워프가 아니라 그 위에 얹는 `bloom` 레이어에서 나간다.

## 흔한 실수

- **배율이 크다.** `p`가 ±10쯤을 넘으면 높은 단계가 에일리어싱되어 노이즈처럼 자글거린다. `detail`이나 배율을 낮춘다.
- **분기 안의 도함수.** `dFdx`는 균일하지 않은 제어 흐름 안에서 정의되지 않는다. 분기 전에 계산한다.
- **해상도에 좌우되는 굴곡.** 좌표 자체의 도함수로 나누지 않고 `dFdx(h)`를 쓰면 큰 캔버스에서 주름이 납작해진다.
  스케치처럼 나눈다.
- **각진 법선.** 화면 공간 도함수는 2×2 픽셀 묶음 단위로 구한다. 아주 날카로운 주름에서는 음영이 각져 보인다.
  `detail`이나 `relief`를 낮추거나, T2 필드에서 유한 차분을 쓴다.
- **톤 매핑을 건너뛴다.** 확산광과 테두리를 더하면 능선에서 1을 넘는다. 잘라 내면 평평한 흰 얼룩이 된다. 한 번
  톤 매핑한다(`finish_aces`).
- **라이트 테마.** 스케치는 불투명한 표면이라 두 테마 모두에서 동작한다. 다만 밝은 페이지에 어두운 바탕 토큰은
  무거운 덩어리가 된다. 라이트 테마에서 밝게 풀리는 토큰을 고른다.

## 조합

- T2 블룸 레이어(`composite.mipBloom`)와 `tone` 레이어를 더하면 **실크·크롬**이다.
- 높이를 코사인 팔레트([`palettes`](palettes.ko.md))로 칠하면 기름막 같은 무지갯빛이 된다.
- 도형([`sdf-ops`](sdf-ops.ko.md))으로 마스크하면 새틴을 채운 로고가 된다.
- 스크롤로 속도를 늦추면(`speed`를 `scroll`에 묶는다) 페이지를 내릴수록 천이 가라앉는다.

## 출처

- The Book of Shaders, "Shaping functions": https://thebookofshaders.com/05/
- Inigo Quilez, "Domain Warping"(사인 대신 노이즈로 같은 생각): https://iquilezles.org/articles/warp/
- Christophe Schlick, "An Inexpensive BRDF Model for Physically-based Rendering", 1994(Fresnel
  근사): https://doi.org/10.1111/1467-8659.1330233
- Krzysztof Narkowicz, "ACES Filmic Tone Mapping Curve": https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/
