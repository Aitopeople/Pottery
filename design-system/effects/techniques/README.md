# Technique cards

Read these when the catalog has no effect for a look and you write one with `defineEffect` (the effects
[README](../README.md), "Writing an effect that is not in the catalog"). Start from the closest catalog effect
(`pottery add effect <name> --as <new-name>`), split the look into generator / warp / color mapping / mask /
finish / interaction, and read the card for the part that is missing.

Every card has the same sections: what it draws and which looks use it, the idea, a sketch, the parameters with
safe ranges, the cost and its tier, common mistakes, how it combines with other cards, and sources. The chunk names
are those of [`std/REFERENCE.md`](../std/REFERENCE.md); costs are multiples of the same flat baseline as
`components/effects/std/costs.ts`.

**The sketches are tested.** Each sketch is a `defineEffect({ … })` call (plain JavaScript, with `glsl: SKETCH`)
and the GLSL it names. `techniques.test.ts` builds every sketch from the card itself and compiles it with the real
chunks; `techniques.slow.test.ts` renders it in headless Chromium and checks it is not blank and renders the same
twice. Copy a sketch as the start of an effect, then rename it and give it your own props.

## By look

The looks are the rows of the plan's [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응).

| Look | Cards |
| --- | --- |
| Mesh blob (메시 블롭) | [idw-points](idw-points.md), then [fbm](fbm.md) for an organic edge |
| Aurora curtain (오로라 커튼) | [ribbons](ribbons.md), [palettes](palettes.md) for the hue sweep, [curve-glow](curve-glow.md) for bright hems |
| God-ray hero (신의 빛줄기 히어로) | [polar-rays](polar-rays.md) over [idw-points](idw-points.md) |
| Flowing ink (흐르는 잉크) | [domain-warp](domain-warp.md), [palettes](palettes.md) |
| Silk and chrome (실크·크롬) | [tri-warp](tri-warp.md), [palettes](palettes.md) |
| Volumetric light (볼류메트릭 빛) | [volumetric](volumetric.md) |
| Metaballs (메타볼) | [metaballs](metaballs.md), [palettes](palettes.md); [sdf-ops](sdf-ops.md) for constant-width outlines |
| Retro dither (레트로 디더) | [halftone-dither](halftone-dither.md) over [fbm](fbm.md) or [domain-warp](domain-warp.md) |
| Halftone print (하프톤 인쇄) | [halftone-dither](halftone-dither.md) over [idw-points](idw-points.md) |
| Star-field warp (별밭 워프) | [hash-cells](hash-cells.md) |
| Neon sign (네온 사인) | [curve-glow](curve-glow.md) on an [sdf-ops](sdf-ops.md) shape |
| Line bundle (선 다발) | [curve-glow](curve-glow.md) |
| Scroll reveal hero (스크롤 리빌 히어로) | [reveal-masks](reveal-masks.md), [sdf-ops](sdf-ops.md) for the opening's shape |
| 3D wave gradient (3D 물결 그라디언트) | [fbm](fbm.md) or [domain-warp](domain-warp.md) on `coord_perspective`, [halftone-dither](halftone-dither.md) |
| Liquid metal logo (리퀴드 메탈 로고) | [sdf-ops](sdf-ops.md) for the shape, [palettes](palettes.md) for the repeating bands |

## By part of the look

| Part | Cards |
| --- | --- |
| Generator | [idw-points](idw-points.md), [fbm](fbm.md), [ribbons](ribbons.md), [polar-rays](polar-rays.md), [metaballs](metaballs.md), [hash-cells](hash-cells.md), [curve-glow](curve-glow.md), [tri-warp](tri-warp.md), [volumetric](volumetric.md) |
| Warp | [domain-warp](domain-warp.md), [tri-warp](tri-warp.md) |
| Color mapping | [palettes](palettes.md), [halftone-dither](halftone-dither.md) |
| Shape and mask | [sdf-ops](sdf-ops.md), [reveal-masks](reveal-masks.md), [metaballs](metaballs.md) |

## Cost at a glance

Measured for each whole sketch on SwiftShader at 1280×720 (`techniques.slow.test.ts` prints the table), as a
multiple of the flat baseline: the median of three runs, which differ by about 10%. That baseline is a bare
gradient with no tail, the scale `std/costs.ts` uses, on which T1 allows about 16× and T2 about 64× (its field
renders at half resolution). verify measures against the baseline pass with the tail, where the caps are 8× and
32× (the effects README, Budgets).

| Card | Kind | Tier | Passes | Cost |
| --- | --- | --- | ---: | ---: |
| [idw-points](idw-points.md) | generator | T1 | 1 | 9.4× |
| [fbm](fbm.md) | generator | T1 | 1 | 11.7× |
| [domain-warp](domain-warp.md) | generator | T2 | 2 | 15.8× |
| [ribbons](ribbons.md) | generator | T1 | 1 | 7.7× |
| [polar-rays](polar-rays.md) | generator | T1 | 1 | 5.5× |
| [metaballs](metaballs.md) | generator | T1 | 1 | 7.3× |
| [hash-cells](hash-cells.md) | generator | T1 | 1 | 13.7× |
| [curve-glow](curve-glow.md) | generator | T1 | 1 | 9.4× |
| [sdf-ops](sdf-ops.md) | generator | T1 | 1 | 3.9× |
| [palettes](palettes.md) | generator | T1 | 1 | 9.9× |
| [tri-warp](tri-warp.md) | generator | T1 | 1 | 7.1× |
| [volumetric](volumetric.md) | generator | T2 | 2 | 20.9× |
| [halftone-dither](halftone-dither.md) | generator | T1 | 1 | 10.9× |
| [reveal-masks](reveal-masks.md) | pointwise, over a backdrop | T1 | 1 | 9.2× |

## Rules every card repeats

- Colors come from token props, arrive as OKLab, mix in OKLab, add as light in linear RGB; the output stage encodes
  sRGB and dithers. A vec3 or vec4 of literals other than 0 and 1 is a color literal and the compiler warns.
- Randomness comes from `noise.hash` (integer PCG). `fract(sin(…))` is rejected.
- Motion follows `c.time` or `frame.time`, never a per-frame step; smoothing uses `1 − exp(−dt/τ)`.
- Edges use `fwidth` (`sdf_aastep`, `sdf_fill`), computed before any branch that differs between pixels.
- Added light vanishes on a light page: return premultiplied coverage, or branch on `c.dark` and declare
  `themes: { light: "ink" }` (the compiler asks for the two together).
- Over budget: fewer octaves, then fewer warp levels, then a smaller loop; then declare T2.

## Licensing

The cards explain techniques in our own words with our own short GLSL built from the standard chunks. Sources are
public articles and papers, cited by URL. Code from React Bits (Commons Clause), LYGIA (Prosperity) or Shadertoy
(CC BY-NC-SA unless marked) is never copied; Paper (Apache-2.0) was studied, not copied.
