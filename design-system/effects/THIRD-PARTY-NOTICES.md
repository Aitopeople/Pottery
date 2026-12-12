# Pottery effects — Third-party notices / 효과 출처 고지

The names below identify the published formulas, standards and design references used in Pottery's shader chunks, effects and mask preprocessing. Each effect's `effect.md` or `effect.ko.md` gives further reading for that effect.

아래에는 Pottery의 셰이더 조각, 효과, 마스크 전처리에 쓰인 공식과 표준, 설계에 참고한 자료를 적었다. 각 효과의 `effect.md`와 `effect.ko.md`에서 그 효과에 관한 자료를 더 볼 수 있다.

## Formulas and standards / 공식과 표준

| In Pottery / 사용처 | What Pottery uses / 사용한 내용 | Source / 출처 |
| --- | --- | --- |
| `noise.hash` | The GPU functions `pcg`, `pcg2d` and `pcg3d` use constants from Melissa E. O’Neill’s PCG. / GPU 해시 함수 세 개에 Melissa E. O’Neill의 PCG 상수를 쓴다. | Mark Jarzynski & Marc Olano, [Hash Functions for GPU Rendering](https://www.jcgt.org/published/0009/03/02/), JCGT 9(3), 2020. |
| `mesh-gradient`, `metaballs` | The CPU seed hash mixes its inputs with 32-bit primes from Yann Collet’s xxHash and finishes with Chris Wellons’s hash-prospector xorshift/multiply sequence. / CPU에서 시드를 해시할 때 Yann Collet의 xxHash 32비트 소수로 입력을 섞고 Chris Wellons의 hash-prospector가 찾은 시프트·XOR·곱셈으로 마무리한다. | Chris Wellons, [Prospecting for Hash Functions](https://nullprogram.com/blog/2018/07/31/), 2018. |
| `noise.ign`, `composite.mipBloom` | The published interleaved gradient noise constants and the idea of accumulating bloom across downsampled levels. Pottery weights successive bloom levels by a factor of √2 and normalizes the sum. / 인터리브드 그라디언트 노이즈 상수와 축소한 레벨을 합산하는 블룸 기법을 쓴다. 블룸 가중치는 레벨마다 √2배로 늘린 뒤 합이 1이 되게 정규화한다. | Jorge Jimenez, [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/), SIGGRAPH 2014. |
| `sdf.box`, `sdf.roundedBox`, `sdf.capsule`, `sdf.arc`, `sdf.smin` | Distances to a box, rounded box, line segment and arc, and the quadratic smooth minimum for joining distance fields. / 상자·둥근 상자·선분·원호까지의 거리 식과 거리장을 잇는 2차 평활 최솟값을 쓴다. | Inigo Quilez, [2D distance functions](https://iquilezles.org/articles/distfunctions2d/) and [smooth minimum](https://iquilezles.org/articles/smin/). |
| `noise.fbm`, `noise.warp1`, `noise.warp2`, `color.cosinePalette` | Per-octave rotation, domain-warp sampling offsets and the cosine palette formula. / 옥타브마다 회전하는 기법, 도메인 워프의 샘플 좌표 오프셋, 코사인 팔레트 식을 쓴다. | Inigo Quilez, [fBM](https://iquilezles.org/articles/fbm/), [Domain Warping](https://iquilezles.org/articles/warp/) and [palettes](https://iquilezles.org/articles/palettes/). |
| `color.oklab` | The Oklab matrices are Björn Ottosson’s published definition. The sRGB transfer functions follow IEC 61966-2-1. / Oklab 변환에는 Björn Ottosson이 발표한 행렬을, sRGB 변환에는 IEC 61966-2-1의 전달 함수를 쓴다. | Björn Ottosson, [A perceptual color space for image processing](https://bottosson.github.io/posts/oklab/), 2020. IEC 61966-2-1, sRGB. |
| `color.blend` | The separable blend modes operate on each color channel independently. / 채널마다 독립적으로 계산하는 분리형 블렌드 식을 쓴다. | W3C, [Compositing and Blending Level 1](https://www.w3.org/TR/compositing-1/#blendingseparable). |
| `finish.tonemap` | `finish_aces` uses the coefficients of Narkowicz’s fitted tone curve. / `finish_aces`는 Narkowicz가 근사한 톤 곡선의 계수를 쓴다. | Krzysztof Narkowicz, [ACES Filmic Tone Mapping Curve](https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/), 2016. |
| `composite.bicubicUp` | Pottery computes the uniform cubic B-spline basis weights and pairs adjacent texels to upsample a field with four bilinear reads. The chunk was written from the published method. / Pottery는 균일 3차 B-스플라인의 기저 가중치를 구하고 이웃 텍셀을 쌍으로 묶어 쌍선형 읽기 네 번으로 필드를 확대한다. 문헌의 방법에서 출발해 작성했다. | Christian Sigg & Markus Hadwiger, [Fast Third-Order Texture Filtering](https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-20-fast-third-order-texture-filtering), GPU Gems 2, ch. 20, 2005. Danny Ruijters, Bart M. ter Haar Romeny & Paul Suetens, *Efficient GPU-Based Texture Interpolation using Uniform B-Splines*, Journal of Graphics Tools 13(4), 2008. |
| `text-mask`, `svg-mask` | The CPU preprocessing step computes distances inside and outside the outline with the Euclidean distance transform. / CPU 전처리에서 유클리드 거리 변환을 써서 윤곽선 안팎의 거리를 구한다. | Pedro Felzenszwalb & Daniel Huttenlocher, [Distance Transforms of Sampled Functions](https://doi.org/10.4086/toc.2012.v008a019), 2012. |

## Paper Shaders

Pottery's effect sources credit Paper Shaders (Apache-2.0) for the following design ideas. The implementations listed here were written for Pottery.

다음 효과의 소스에는 설계에 참고한 Paper Shaders(Apache-2.0)를 표기했다. 아래의 구현은 Pottery용으로 작성했다.

| Pottery | Design reference / 참고한 설계 | Paper Shaders |
| --- | --- | --- |
| `mesh-gradient` | Inverse-distance color weights, two sine warps near the center and a radius-dependent swirl. / 거리에 반비례하는 색 가중치, 중심 부근의 사인 워프 두 번, 반경에 따른 회전을 쓴다. | [Mesh Gradient](https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/mesh-gradient.ts) |
| `grain-gradient` | Add grain to a warped shape field before reducing it to color bands. / 워프한 도형의 필드에 그레인을 더한 뒤 색 띠로 나눈다. | [Grain Gradient](https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/grain-gradient.ts) |
| `light-rays` | Combine angular noise with pulses that travel out from a light source. / 광원 둘레의 각도에 따른 노이즈와 바깥쪽으로 퍼지는 맥동을 곱한다. | [God Rays](https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/god-rays.ts) |
| `liquid-metal` and mask preprocessing / 마스크 전처리 | Use a Poisson edge gradient to shape metallic bands. Pottery computes the edge gradient in its text and SVG mask preprocessing. / 푸아송 방정식으로 구한 가장자리 그라디언트로 금속 띠를 휘게 한다. Pottery에서는 텍스트·SVG 마스크를 전처리할 때 이 그라디언트를 구한다. | [Liquid Metal](https://github.com/paper-design/shaders/blob/main/packages/shaders/src/shaders/liquid-metal.ts) |

Paper Shaders also inspired the name and look of `fluted-glass`. Pottery's version refracts the underlying layer through a single flute profile.

`fluted-glass`의 이름과 외형도 Paper Shaders에서 참고했다. Pottery는 한 가지 골 모양을 따라 아래 레이어를 굴절시킨다.

## Source licenses / 원자료 라이선스

The source credits identify xxHash as BSD-2-Clause, Wellons’s hash-prospector as public domain, and Ottosson’s Oklab code as public domain or MIT. The PCG constants are credited to O’Neill’s PCG. Mark Jarzynski published matching implementations of [pcg](https://github.com/markjarzynski/TitanEngine/blob/dfc5c7e356a964ab3b78c7fb6c199825e48416df/shaders/hash_functions/pcg.frag), [pcg2d](https://github.com/markjarzynski/TitanEngine/blob/dfc5c7e356a964ab3b78c7fb6c199825e48416df/shaders/hash_functions/pcg2d.frag) and [pcg3d](https://github.com/markjarzynski/TitanEngine/blob/dfc5c7e356a964ab3b78c7fb6c199825e48416df/shaders/hash_functions/pcg3d.frag) in TitanEngine under the [MIT license](https://github.com/markjarzynski/TitanEngine/blob/dfc5c7e356a964ab3b78c7fb6c199825e48416df/LICENSE), reproduced below. The terms for the separate 2020 JCGT code supplement and Quilez’s original Shadertoy examples remain unverified.

소스에 기록된 원자료 라이선스는 xxHash가 BSD-2-Clause, Wellons의 hash-prospector가 퍼블릭 도메인, Ottosson의 Oklab 코드가 퍼블릭 도메인 또는 MIT다. PCG 상수의 출처는 O’Neill의 PCG다. Mark Jarzynski가 TitanEngine에 공개한 세 함수는 Pottery의 해시와 같은 연산을 사용한다. 이 배포본의 MIT 라이선스를 아래에 싣는다. 별도로 배포된 2020년 JCGT 보충 자료의 코드와 Quilez의 Shadertoy 원본 예제의 라이선스는 확인되지 않았다.

### TitanEngine

```text
Copyright 2022 Mark Jarzynski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
