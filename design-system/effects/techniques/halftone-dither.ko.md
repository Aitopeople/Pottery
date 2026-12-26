# 하프톤과 디더

연속된 톤을 점이나 두 색의 무늬로 바꾼다. 인쇄 스크린, 만화 망점, 레트로 1비트 룩.

## 그리는 것

매끄러운 이미지를 프린터나 옛 화면이 그리듯 다시 그린다. 회전한 격자 위에서 어두울수록 커지는 점이거나, 두 토큰
색으로 된 바둑판 같은 Bayer 무늬다. [룩 표](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)에서는
**하프톤 인쇄**, **레트로 디더**, 그리고 **3D 물결 그라디언트**의 고운 하프톤이다. 카탈로그의 `halftone`,
`dither`, `overprint`가 이 기법으로 만들어졌다.

## 원리

둘 다 톤을 두 색으로 줄이고, 픽셀을 쓰는 방식이 다르다. **하프톤**은 평면을 회전한 칸 격자로 덮고, 칸마다 중심에서
톤을 한 번 읽어 면적이 그 톤과 같은 점을 그린다. 중간 회색이면 칸의 절반이 잉크이므로 반지름은 톤의 제곱근으로
커진다. 점 가장자리는 `fwidth`로 안티에일리어싱한다. **Bayer 디더**는 (굵은) 픽셀마다 톤을 순서 행렬의 임계값과
비교한다. 행렬은 이웃한 값끼리 최대한 다르게 짜여 있어, 중간 톤이 두 색의 규칙적인 무늬가 된다. 둘 다 선형 빛이
아니라 지각에 맞는(sRGB 같은) 톤을 비교해야 한다. 칸 중심에서 톤을 읽으려면 지금 픽셀이 아닌 다른 점의 톤이
필요하다. 생성기는 그 점에서 필드 함수를 부르면 되고, 다른 레이어 위의 레이어는 `gather`(아래를 읽는다)여야 하므로
패스가 하나 더 든다.

## 스케치

`generator` · `T1` · 패스 1개

```ts
defineEffect({
  name: "halftone-dither-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "A field printed as halftone dots or a Bayer dither", ko: "필드를 하프톤 점이나 Bayer 디더로 찍기" },
  props: {
    colors: { type: "colors", default: ["--color-surface", "--color-fg"], min: 2, max: 2 },
    style: { type: "enum", options: ["halftone", "bayer"], default: "halftone" },
    size: { type: "number", default: 9, range: [4, 40] },
    angle: { type: "number", default: 0.26, range: [0, 1.58] },
    pixel: { type: "number", default: 2, range: [1, 6] },
  },
  uses: ["noise.fbm", "finish.halftoneCell", "finish.bayer", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
// 찍을 톤, 0(종이)부터 1(잉크)까지. 어떤 필드든 되고, 칸 중심에서 읽을 수 있게 함수로 둔다.
float tone(vec2 px, Ctx c) {
  return smoothstep(0.3, 0.7, noise_fbm(px / c.res.y * 3.0 + vec2(c.time * 0.05, c.seed), 3));
}

vec4 effect(Ctx c) {
  float ink;
  if (p_style == 0) {
    // 하프톤: 칸 중심의 톤으로, 면적이 그 톤과 같은 점을 그린다.
    vec4 cell = finish_halftoneCell(c.px, p_size, p_angle);
    ink = finish_halftoneDot(cell.xy, tone(cell.zw, c));
  } else {
    // Bayer: 굵은 칸마다 톤을 순서 임계값과 비교한다. 칸은 CSS px를 렌더 픽셀의 정수로 맞춘 크기다.
    vec2 cell = floor(gl_FragCoord.xy / max(1.0, floor(p_pixel * c.pixelRatio + 0.5)));
    ink = step(finish_bayer(cell, 4), tone(c.px, c));
  }
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, ink)), 1.0);
}
```

## 파라미터

| 파라미터 | 안전 범위 | 하는 일 |
| --- | --- | --- |
| `style` | halftone, bayer | 스크린 위의 점이거나 순서 무늬. 유니폼 스위치라 둘 다 컴파일된다. |
| `size` | 4–40 | CSS px 단위의 하프톤 칸 크기. 6–10은 인쇄, 20 이상은 팝아트로 보인다. |
| `angle` | 0–π/2 | 스크린 각도. 15°(0.26)가 단색 잉크의 전형적인 각도다. CMYK는 15°, 75°, 0°, 45°를 쓴다. |
| `pixel` | 1–6 | CSS px 단위의 Bayer 칸. 1은 고운 질감, 3–4는 굵은 레트로다. |
| Bayer 행렬 | 2, 4, 8 | 2는 거칠고 줄무늬가 지고, 4가 보통이며, 8은 무늬가 더 곱고 그라디언트가 매끄럽다. |
| 톤 매핑 | smoothstep | 입력의 대비. 하프톤이 빈 종이와 꽉 찬 잉크까지 가려면 0–1 전 범위가 필요하다. |

## 비용

실측(스케치 전체, 1280×720, SwiftShader, 평탄 기준선의 배수): **10.9×**. 스크린은 싸다. `finish.halftoneCell`이
1.3×, `finish.bayer`가 1.9×다. 비용은 톤 필드에서 나온다(3옥타브 fbm, 6×쯤). T1이다.

- 두 스타일 모두 톤을 픽셀당 한 번 계산한다. 다른 레이어 위에서 하프톤은 `gather`(패스 하나 더)가 필요하다. Bayer
  디더는 필요 없다. pointwise 레이어가 자기 픽셀에서 `below`를 임계값과 비교하면 된다.
- CMYK는 스크린 넷에 톤 읽기 넷이다. 톤 비용의 네 배다.

## 흔한 실수

- **하프톤인데 톤을 그 픽셀에서 읽는다.** 점 가장자리가 이미지를 따라 들쭉날쭉해진다. 톤은 칸 중심(`cell.zw`)에서
  읽는다.
- **반지름을 톤에 비례시킨다.** 중간 회색이 너무 밝게 나온다. 면적이 톤과 같아야 한다. 조각이 그렇게 한다.
- **선형 휘도를 비교한다.** 무늬가 너무 어둡게 보인다. sRGB 같은 톤을 비교한다(입력이 빛이면 먼저
  `color_linearToSrgb`).
- **굵은 디더에 `gl_FragCoord`를 그대로 쓴다.** 렌더 픽셀을 세는 값이라 2× 화면에서는 칸이 의도한 크기의 절반이
  된다. 칸 크기에 `c.pixelRatio`를 곱하고 반올림한다. 픽셀의 정수배가 아닌 칸은 크기가 들쭉날쭉해진다.
- **점 가장자리에 `step`.** 점에 계단이 진다. `finish_halftoneDot`은 `fwidth`를 쓴다. 비균일 분기 밖에 둔다(여기서는
  유니폼으로 분기하므로 안전하다).
- **스크린을 움직인다.** 멈춘 이미지 위로 격자가 움직이면 어른거린다. 톤을 움직이고 스크린은 고정한다.
- **라이트와 다크 테마.** 종이와 잉크가 토큰(`--color-surface`, `--color-fg`)이라 테마에 따라 바뀐다. 하드코딩한
  흰 바탕에 검정은 바뀌지 않는다.

## 조합

- [`idw-points`](idw-points.ko.md)나 [`fbm`](fbm.ko.md)을 톤으로 찍고(**하프톤 인쇄**) 위에 `paper-texture`를
  곱한다.
- [`domain-warp`](domain-warp.ko.md) 필드를 Bayer 4로 디더하면 **레트로 디더**다.
- 원근 평면 위의 아주 고운 하프톤(size 4–5)이 **3D 물결 그라디언트**다.
- 두 잉크 색을 램프([`palettes`](palettes.ko.md))로 칠하면 듀오톤 인쇄가 된다.

## 출처

- Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE ICC 1973
  (요약): https://en.wikipedia.org/wiki/Ordered_dithering
- Robert Ulichney, "Digital Halftoning", MIT Press 1987: https://mitpress.mit.edu/9780262210096/digital-halftoning/
- Bart Wronski, "Dithering part three: real world 2D quantization dithering":
  https://bartwronski.com/2016/10/30/dithering-part-three-real-world-2d-quantization-dithering/
