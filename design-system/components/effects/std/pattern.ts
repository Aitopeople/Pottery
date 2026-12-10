import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/** Pattern generators: the shapes behind mesh gradients, auroras, light rays, blobs, silk, star fields and neon lines. */
export const pattern = {
  "pattern.idwPoints": {
    deps: [],
    glsl: glsl`
vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power) {
  vec2 d = p - point;
  float w = 1.0 / pow(dot(d, d) + 1e-4, 0.5 * power);
  return vec4(w * value, w);
}

vec3 pattern_idwBlend(vec4 sum) {
  return sum.xyz / max(sum.w, 1e-12);
}
`,
    doc: {
      summary: {
        en: "Inverse-distance-weighted color points: every pixel is a weighted average of up to 8 colors, heavier the closer their point. The core of a mesh gradient. The effect loops over its points and adds `pattern_idwPoint` for each; `pattern_idwBlend` divides the sum.",
        ko: "역거리 가중 색점. 픽셀마다 최대 8개 색의 가중 평균을 내고, 점이 가까울수록 무겁게 친다. 메시 그라디언트의 핵심. 효과가 점마다 루프를 돌며 `pattern_idwPoint`를 더하고, `pattern_idwBlend`가 그 합을 나눈다.",
      },
      signatures: ["vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power)", "vec3 pattern_idwBlend(vec4 sum)"],
      params: [
        { name: "p", range: "any", text: { en: "The pixel, in the same space as the points (usually `coord_aspect`).", ko: "픽셀. 점과 같은 공간(보통 `coord_aspect`)." } },
        { name: "point", range: "any", text: { en: "One point's position; usually moved on the CPU (`cpu` step) once per frame and read from a uniform array.", ko: "점 하나의 위치. 보통 CPU(`cpu` 단계)에서 프레임마다 한 번 움직이고 uniform 배열에서 읽는다." } },
        { name: "value", range: "OKLab", text: { en: "That point's color, in OKLab so the blends stay vivid; convert the result with `color_oklabToLinear`.", ko: "그 점의 색. 섞인 색이 탁해지지 않도록 OKLab으로 넘기고, 결과를 `color_oklabToLinear`로 바꾼다." } },
        { name: "power", range: "1–6", text: { en: "Falloff; 2 is soft, 3.5 is the usual mesh look, 6 nearly hard cells.", ko: "감쇠. 2는 부드럽고, 3.5가 흔한 메시 룩, 6이면 거의 딱딱한 칸이다." } },
        { name: "sum", range: "xyz weighted values, w weights", text: { en: "The `pattern_idwPoint` results of every point, added up.", ko: "모든 점의 `pattern_idwPoint` 결과를 더한 값." } },
      ],
      returns: {
        range: "within the values",
        text: {
          en: "`pattern_idwPoint`: (weight × value, weight) for one point. `pattern_idwBlend`: the weighted average, in the space of the values.",
          ko: "`pattern_idwPoint`: 점 하나의 (가중치 × 값, 가중치). `pattern_idwBlend`: 가중 평균. 값과 같은 공간.",
        },
      },
      ops: { en: "Per point: one pow and one division. One division to blend", ko: "점마다 pow 1회, 나눗셈 1회. 섞을 때 나눗셈 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec4 sum = vec4(0.0);
for (int i = 0; i < 6; i++) {
  float a = float(i) * 2.399 + c.time * 0.2;
  vec2 point = 0.35 * vec2(cos(a), sin(a * 1.3));
  vec3 color = vec3(0.7, 0.15 * cos(float(i) * 1.7), 0.15 * sin(float(i) * 1.7));
  sum += pattern_idwPoint(p, point, color, 3.5);
}
return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);`,
      },
      mistakes: [
        { en: "Averaging sRGB or linear colors: the midpoints turn grey or muddy. Average OKLab.", ko: "sRGB나 linear 색을 평균한다. 중간색이 회색이나 탁한 색이 된다. OKLab으로 평균한다." },
        { en: "Moving the points in the shader with noise: that is per-pixel work for a per-frame value. Move them in `cpu`.", ko: "셰이더 안에서 노이즈로 점을 움직인다. 프레임마다 한 번이면 될 값을 픽셀마다 계산한다. `cpu`에서 움직인다." },
        {
          en: "Copying the points or colors into local arrays, or passing an array to a helper function: GLSL copies an array argument at every call, per pixel (measured on SwiftShader with four points: 17× the baseline instead of 9× for the same picture). Index the uniform arrays inside the loop.",
          ko: "점이나 색을 지역 배열로 옮기거나 배열을 보조 함수에 넘긴다. GLSL은 배열 인자를 호출할 때마다, 픽셀마다 복사한다(SwiftShader 실측, 점 4개: 같은 그림이 기준의 9배가 아니라 17배). 루프 안에서 uniform 배열을 바로 인덱싱한다.",
        },
      ],
    },
  },

  "pattern.ribbon": {
    deps: [],
    glsl: glsl`
float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width) {
  float a = p.x * freq + phase;
  float slope = amp * freq * cos(a);
  float d = abs(p.y - (y0 + amp * sin(a))) * inversesqrt(1.0 + slope * slope);
  return 1.0 - smoothstep(0.0, width, d);
}

float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height) {
  float t = (p.y - (y0 + amp * sin(p.x * freq + phase))) / height;
  return smoothstep(-0.08, 0.0, t) * (1.0 - smoothstep(0.0, 1.0, t));
}
`,
    doc: {
      summary: {
        en: "Sine ribbons and curtains: a soft band along y = y0 + amp·sin(freq·x + phase), or a curtain that hangs from that hem and fades upward. Auroras, waves, flowing lines.",
        ko: "사인 리본과 커튼. y = y0 + amp·sin(freq·x + phase)를 따라가는 부드러운 띠, 또는 그 선을 밑단으로 위로 사라지는 커튼. 오로라, 물결, 흐르는 선.",
      },
      signatures: [
        "float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width)",
        "float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height)",
      ],
      params: [
        { name: "p", range: "any", text: { en: "The point; warp `p.x` with noise first for an irregular hem.", ko: "점. 밑단을 불규칙하게 하려면 먼저 `p.x`를 노이즈로 흔든다." } },
        { name: "y0, amp", range: "units of p", text: { en: "Center line and wave height.", ko: "중심선과 물결 높이." } },
        { name: "freq, phase", range: "radians per unit, radians", text: { en: "Wave frequency and offset; animate `phase`.", ko: "물결 주파수와 위상. `phase`로 움직인다." } },
        { name: "width", range: "> 0", text: { en: "Half-width of the ribbon's falloff.", ko: "리본이 사라지는 반폭." } },
        { name: "height", range: "> 0", text: { en: "How far the curtain reaches above its hem.", ko: "커튼이 밑단 위로 뻗는 높이." } },
      ],
      returns: { range: "0–1", text: { en: "Coverage; brightest on the line (ribbon) or just above the hem (curtain).", ko: "덮임 정도. 리본은 선 위에서, 커튼은 밑단 바로 위에서 가장 밝다." } },
      ops: { en: "One sin, one cos, one inversesqrt", ko: "sin 1회, cos 1회, inversesqrt 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
float wobble = 0.15 * noise_simplex2(vec2(p.x * 1.5, c.time * 0.2));
float body = pattern_curtain(vec2(p.x + wobble, p.y), -0.15, 0.08, 4.0, c.time, 0.5);
float line = pattern_ribbon(p, 0.2, 0.05, 6.0, -c.time * 1.3, 0.03);
return vec4(vec3(0.1, 0.8, 0.5) * body + vec3(0.6, 0.4, 1.0) * line, 1.0);`,
      },
      mistakes: [
        { en: "Measuring the vertical distance only: the ribbon gets thin on steep slopes. This chunk divides by the slope already; do not undo it.", ko: "세로 거리만 재면 기울기가 큰 곳에서 리본이 가늘어진다. 이 조각은 이미 기울기로 나눈다. 되돌리지 않는다." },
        { en: "Stacking more than 4 ribbons per layer: each is a sin and a cos per pixel; use a loop bounded at 8 and keep the count low.", ko: "레이어 하나에 리본을 4개보다 많이 쌓는다. 하나마다 픽셀당 sin과 cos가 든다. 상한 8인 루프에 넣고 개수를 적게 둔다." },
      ],
    },
  },

  "pattern.polarRays": {
    deps: [],
    glsl: glsl`
float pattern_polarRays(vec2 p, vec2 origin, float count, float sharpness, float phase) {
  vec2 d = p - origin + vec2(1e-6, 0.0);
  float a = atan(d.y, d.x);
  float n = floor(count);
  float r = 0.6 * (0.5 + 0.5 * cos(a * n + phase)) + 0.4 * (0.5 + 0.5 * cos(a * (n + 3.0) - 1.3 * phase));
  return pow(r, sharpness);
}
`,
    doc: {
      summary: {
        en: "Light rays from a point: two angular waves beat against each other so the rays look uneven. Multiply by a radial falloff for god rays.",
        ko: "한 점에서 뻗는 빛줄기. 각도 방향의 두 물결이 서로 어긋나 빛줄기가 고르지 않아 보인다. 반지름 감쇠를 곱하면 갓 레이(god rays)가 된다.",
      },
      signatures: ["float pattern_polarRays(vec2 p, vec2 origin, float count, float sharpness, float phase)"],
      params: [
        { name: "p, origin", range: "any", text: { en: "The point and the light's position, in one space.", ko: "점과 광원 위치. 같은 공간." } },
        { name: "count", range: "2–40", text: { en: "Rays around the circle; rounded down so there is no seam.", ko: "한 바퀴의 빛줄기 수. 이음매가 없도록 내림한다." } },
        { name: "sharpness", range: "1–16", text: { en: "Higher makes thinner rays.", ko: "클수록 빛줄기가 가늘다." } },
        { name: "phase", range: "radians", text: { en: "Turns the rays; animate slowly.", ko: "빛줄기를 돌린다. 천천히 움직인다." } },
      ],
      returns: { range: "0–1", text: { en: "Ray intensity by angle only.", ko: "각도에 따른 빛줄기 세기." } },
      ops: { en: "One atan, two cos, one pow", ko: "atan 1회, cos 2회, pow 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec2 o = vec2(0.0, 0.6);
float rays = pattern_polarRays(p, o, 14.0, 4.0, c.time * 0.3);
float fall = exp(-2.5 * length(p - o));
return vec4(vec3(1.0, 0.9, 0.7) * rays * fall, 1.0);`,
      },
      mistakes: [
        { en: "Leaving out the radial falloff: rays then reach the corners at full strength and look like a pinwheel.", ko: "반지름 감쇠를 빼면 빛줄기가 모서리까지 같은 세기로 뻗어 바람개비처럼 보인다." },
        { en: "Adding rays with alpha-over: light adds. Use `blend=\"add\"` or `screen`, in linear RGB.", ko: "빛줄기를 알파 덮기로 합친다. 빛은 더해진다. linear RGB에서 `blend=\"add\"`나 `screen`을 쓴다." },
      ],
    },
  },

  "pattern.metaball": {
    deps: [],
    glsl: glsl`
float pattern_metaball(vec2 p, vec2 center, float radius) {
  vec2 d = p - center;
  float x = clamp(1.0 - dot(d, d) / (radius * radius), 0.0, 1.0);
  return x * x * x;
}

float pattern_metaballs(vec2 p, vec3 balls[8], int count) {
  float sum = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= count) break;
    sum += pattern_metaball(p, balls[i].xy, balls[i].z);
  }
  return sum;
}
`,
    doc: {
      summary: {
        en: "Metaball kernels (1 − d²/r²)³: sum them and threshold the sum, and nearby blobs melt into each other.",
        ko: "메타볼 커널 (1 − d²/r²)³. 합한 뒤 임곗값을 걸면 가까운 덩어리끼리 녹아 붙는다.",
      },
      signatures: ["float pattern_metaball(vec2 p, vec2 center, float radius)", "float pattern_metaballs(vec2 p, vec3 balls[8], int count)"],
      params: [
        { name: "center, radius", range: "units of p; radius > 0", text: { en: "One ball; the kernel is 0 beyond the radius.", ko: "공 하나. 반지름 밖에서는 커널이 0이다." } },
        { name: "balls", range: "xy center, z radius", text: { en: "Up to 8 balls, usually moved in `cpu`.", ko: "최대 8개의 공. 보통 `cpu`에서 움직인다." } },
        { name: "count", range: "1–8", text: { en: "Balls in use.", ko: "쓰는 공의 수." } },
      ],
      returns: { range: "≥ 0", text: { en: "The field; one ball alone is 1 at its center. Threshold around 0.3–0.5.", ko: "필드 값. 공 하나만 있으면 중심에서 1이다. 0.3–0.5 근처에서 임곗값을 건다." } },
      ops: { en: "A dot and a cube per ball", ko: "공마다 dot 1회와 세제곱" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec3 balls[8];
for (int i = 0; i < 8; i++) {
  float a = float(i) * 1.7 + c.time * (0.3 + 0.05 * float(i));
  balls[i] = vec3(0.3 * cos(a), 0.25 * sin(a * 1.4), 0.18);
}
float f = pattern_metaballs(p, balls, 6);
float inside = sdf_aastep(0.4, f);
return vec4(vec3(inside), 1.0);`,
      },
      mistakes: [
        { en: "Thresholding with `step`: the outline aliases. Use `sdf_aastep(threshold, field)`.", ko: "`step`으로 임곗값을 걸면 윤곽이 계단진다. `sdf_aastep(threshold, field)`를 쓴다." },
        { en: "Treating the field as a distance: it is not one; strokes of constant width need a real SDF and `sdf_smin`.", ko: "필드를 거리로 다룬다. 거리가 아니다. 두께가 일정한 외곽선이 필요하면 진짜 SDF와 `sdf_smin`을 쓴다." },
      ],
    },
  },

  "pattern.triWarp": {
    deps: [],
    glsl: glsl`
vec2 pattern_triWarp(vec2 p, int detail, float t) {
  float f = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= detail) break;
    float k = float(i);
    p.x += 0.6 / f * sin(f * p.y + t + k * 1.7);
    p.y += 0.6 / f * cos(f * p.x - 0.8 * t + k * 2.3);
    f *= 1.6;
  }
  return p;
}
`,
    doc: {
      summary: {
        en: "Repeated trigonometric warp: each step bends x by a sine of y and y by a cosine of x, at rising frequency. Silk, liquid chrome, folded fabric.",
        ko: "반복 삼각함수 워프. 단계마다 x를 y의 사인만큼, y를 x의 코사인만큼 휘고 주파수를 높인다. 실크, 리퀴드 크롬, 접힌 천.",
      },
      signatures: ["vec2 pattern_triWarp(vec2 p, int detail, float t)"],
      params: [
        { name: "p", range: "about −3…3", text: { en: "The point; scale sets the fold size.", ko: "점. 배율이 주름 크기를 정한다." } },
        { name: "detail", range: "1–8", text: { en: "Warp steps; 4–6 is silk. The loop is bounded at 8.", ko: "워프 단계 수. 4–6이면 실크. 루프 상한은 8." } },
        { name: "t", range: "any", text: { en: "Time.", ko: "시간." } },
      ],
      returns: { range: "near p", text: { en: "The warped point; feed it to a sine, a ramp or a palette.", ko: "휜 점. 사인, 램프, 팔레트에 넣는다." } },
      ops: { en: "`detail` × (one sin, one cos)", ko: "`detail` × (sin 1회, cos 1회)" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 q = pattern_triWarp(coord_aspect(c.uv, c.aspect) * 3.0, 6, c.time * 0.4);
float v = 0.5 + 0.5 * sin(q.x + q.y);
return vec4(color_cosinePalette(v, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.1, 0.2)), 1.0);`,
      },
      mistakes: [
        { en: "Using it at a large scale (p beyond ±10): the high steps alias into noise. Lower `detail` instead.", ko: "큰 배율(p가 ±10 밖)로 쓰면 높은 단계가 노이즈처럼 앨리어싱된다. 대신 `detail`을 낮춘다." },
        { en: "Expecting the same look at another `detail`: each step changes the shape, not only the fineness.", ko: "`detail`을 바꿔도 같은 모양일 거라 생각한다. 단계마다 모양 자체가 바뀐다." },
      ],
    },
  },

  "pattern.hashCells": {
    deps: ["noise.hash"],
    glsl: glsl`
vec2 pattern_hashCells(vec2 p, float density, float size, float phase) {
  vec2 i = floor(p);
  vec2 f = p - i;
  ivec2 ci = ivec2(i);
  // Never draw a point smaller than about a pixel; spread its energy instead, so it does not flicker.
  float aa = 1.5 * fwidth(p.x);
  float best = 0.0;
  float id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec3 h = noise_hash33(ivec3(ci + o, 7));
      if (h.z >= density) continue;
      float level = h.z / max(density, 1e-4);
      float s0 = size * (0.4 + 0.6 * level);
      float s = max(s0, aa);
      float d = length(vec2(o) + 0.15 + 0.7 * h.xy - f);
      float v = max(1.0 - d / s, 0.0);
      v *= v * (s0 * s0) / (s * s);
      v *= 0.65 + 0.35 * sin(phase * (1.0 + 2.0 * h.x) + 6.2831853 * h.y);
      if (v > best) {
        best = v;
        id = h.x;
      }
    }
  }
  return vec2(best, id);
}
`,
    doc: {
      summary: {
        en: "Hashed cells over a 3×3 neighbourhood: a random point in some cells, each with its own size and twinkle. Star fields, sparkles, dust; layer two scales for parallax.",
        ko: "3×3 이웃을 보는 해시 칸. 일부 칸에 무작위 점이 하나씩 있고, 점마다 크기와 반짝임이 다르다. 별밭, 반짝이, 먼지. 배율 두 개를 겹치면 시차가 생긴다.",
      },
      signatures: ["vec2 pattern_hashCells(vec2 p, float density, float size, float phase)"],
      params: [
        { name: "p", range: "any", text: { en: "Cell space; one unit per cell.", ko: "칸 공간. 1이 한 칸." } },
        { name: "density", range: "0–1", text: { en: "Share of cells that hold a point.", ko: "점이 있는 칸의 비율." } },
        { name: "size", range: "0.02–0.4", text: { en: "Point radius in cells; points never get smaller than a pixel.", ko: "칸 단위 점 반지름. 점은 픽셀보다 작아지지 않는다." } },
        { name: "phase", range: "any", text: { en: "Twinkle; pass time.", ko: "반짝임. 시간을 넘긴다." } },
      ],
      returns: { range: "x 0–1, y 0–1", text: { en: "x: brightness of the brightest point here; y: its random id, for tinting.", ko: "x: 이 픽셀에서 가장 밝은 점의 밝기. y: 그 점의 난수 id(색을 입힐 때)." } },
      ops: { en: "9 hashes, 9 lengths, 9 sin", ko: "해시 9회, length 9회, sin 9회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec2 far = pattern_hashCells(p * 40.0 + vec2(c.time * 0.5, 0.0), 0.35, 0.12, c.time * 2.0);
vec2 near = pattern_hashCells(p * 14.0 + vec2(c.time * 1.5, 0.0), 0.2, 0.08, c.time * 3.0);
float light = far.x * 0.6 + near.x;
return vec4(vec3(light) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.8), near.y), 1.0);`,
      },
      mistakes: [
        { en: "Calling it inside a non-uniform branch: it uses `fwidth`, which is undefined there. Call it unconditionally and use the result in the branch.", ko: "균일하지 않은 분기 안에서 부른다. 안에서 `fwidth`를 쓰므로 결과가 정의되지 않는다. 분기 밖에서 부르고 결과만 분기에서 쓴다." },
        { en: "Using a size above 0.5: points are cut by the 3×3 window and show square edges.", ko: "크기를 0.5보다 크게 준다. 점이 3×3 창에 잘려 네모난 가장자리가 보인다." },
      ],
    },
  },

  "pattern.curveGlow": {
    deps: [],
    glsl: glsl`
float pattern_sineDist(vec2 p, float amp, float freq, float phase) {
  float a = p.x * freq + phase;
  float slope = amp * freq * cos(a);
  return (p.y - amp * sin(a)) * inversesqrt(1.0 + slope * slope);
}

float pattern_curveGlow(float d, float width, float glow) {
  float ad = abs(d);
  float aa = max(fwidth(d), 1e-6);
  float core = 1.0 - smoothstep(0.5 * width - aa, 0.5 * width + aa, ad);
  return core + glow * width / (ad + width);
}
`,
    doc: {
      summary: {
        en: "Glowing lines from a distance: an antialiased core of `width` plus a 1/d halo. `pattern_sineDist` gives the distance to a sine curve; any SDF works too. Neon lines, threads.",
        ko: "거리로 그리는 빛나는 선. 폭 `width`의 안티에일리어싱된 심과 1/d 헤일로. `pattern_sineDist`가 사인 곡선까지의 거리를 주고, 다른 SDF도 쓸 수 있다. 네온 선, 실.",
      },
      signatures: ["float pattern_sineDist(vec2 p, float amp, float freq, float phase)", "float pattern_curveGlow(float d, float width, float glow)"],
      params: [
        { name: "d", range: "signed distance", text: { en: "Distance to the curve, in any units.", ko: "곡선까지의 거리. 단위는 자유." } },
        { name: "width", range: "> 0, units of d", text: { en: "Core thickness.", ko: "심의 두께." } },
        { name: "glow", range: "0–2", text: { en: "Halo strength; 0 is a plain line.", ko: "헤일로 세기. 0이면 그냥 선." } },
      ],
      returns: { range: "0 … 1 + glow", text: { en: "Light, above 1 near the core: add it in linear and tonemap.", ko: "빛의 양. 심 근처에서 1을 넘는다. linear에서 더하고 톤맵한다." } },
      ops: { en: "One fwidth, one smoothstep, one division", ko: "fwidth 1회, smoothstep 1회, 나눗셈 1회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect);
vec3 light = vec3(0.0);
for (int i = 0; i < 4; i++) {
  float k = float(i);
  float d = pattern_sineDist(p - vec2(0.0, 0.08 * k - 0.12), 0.1, 5.0 + k, c.time + k);
  light += pattern_curveGlow(d, 0.006, 0.3) * vec3(0.3 + 0.2 * k, 0.5, 1.0 - 0.2 * k);
}
return vec4(finish_reinhard(light), 1.0);`,
      },
      mistakes: [
        { en: "Drawing dozens of curves per pixel: the cost is curves × pixels. Keep it to 8 or fewer, or render them in a T2 field.", ko: "픽셀마다 곡선 수십 개를 그린다. 비용은 곡선 수 × 픽셀 수다. 8개 이하로 두거나 T2 필드에서 그린다." },
        { en: "Clamping the result to 1 before adding: the halo then cannot build up where lines cross.", ko: "더하기 전에 1로 자른다. 선이 겹치는 곳에서 헤일로가 쌓이지 못한다." },
      ],
    },
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
