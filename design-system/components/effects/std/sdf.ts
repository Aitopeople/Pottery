import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Signed distance functions and antialiasing. Exact 2D distances after Inigo Quilez, "2D distance
 * functions" (iquilezles.org/articles/distfunctions2d), written for Pottery. Negative is inside.
 */
export const sdf = {
  "sdf.circle": {
    deps: [],
    glsl: glsl`
float sdf_circle(vec2 p, float r) {
  return length(p) - r;
}
`,
    doc: {
      summary: { en: "Signed distance to a circle centered at the origin.", ko: "원점이 중심인 원까지의 부호 거리." },
      signatures: ["float sdf_circle(vec2 p, float r)"],
      params: [
        { name: "p", range: "any", text: { en: "The point relative to the center (`p - center`).", ko: "중심 기준의 점(`p - center`)." } },
        { name: "r", range: "≥ 0", text: { en: "Radius, in the units of p.", ko: "반지름. p와 같은 단위." } },
      ],
      returns: { range: "≥ −r", text: { en: "Negative inside, 0 on the edge.", ko: "안쪽은 음수, 경계에서 0." } },
      ops: { en: "One length", ko: "length 1회" },
      example: {
        kind: "shape",
        glsl: glsl`return sdf_circle(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y));`,
      },
      mistakes: [
        { en: "Using uv for a shape layer: shape layers return distance in CSS px, so build `p` from `c.px` and `c.res`.", ko: "shape 레이어에 uv를 쓴다. shape 레이어는 CSS px 단위 거리를 돌려주므로 `c.px`와 `c.res`로 `p`를 만든다." },
        { en: "Scaling p to stretch the circle: the result is no longer a distance; edges blur unevenly.", ko: "원을 늘이려고 p에 배율을 곱한다. 결과가 더는 거리가 아니어서 가장자리가 고르지 않게 흐려진다." },
      ],
    },
  },

  "sdf.ring": {
    deps: [],
    glsl: glsl`
float sdf_ring(vec2 p, float r, float width) {
  return abs(length(p) - r) - 0.5 * width;
}
`,
    doc: {
      summary: { en: "Signed distance to a ring (an annulus) of radius r and thickness width.", ko: "반지름 r, 두께 width인 고리까지의 부호 거리." },
      signatures: ["float sdf_ring(vec2 p, float r, float width)"],
      params: [
        { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
        { name: "r", range: "≥ 0", text: { en: "Radius of the ring's middle line.", ko: "고리 가운데 선의 반지름." } },
        { name: "width", range: "≥ 0", text: { en: "Thickness.", ko: "두께." } },
      ],
      returns: { range: "≥ −width/2", text: { en: "Negative inside the band.", ko: "띠 안쪽은 음수." } },
      ops: { en: "One length, one abs", ko: "length 1회, abs 1회" },
      example: {
        kind: "shape",
        glsl: glsl`return sdf_ring(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 12.0);`,
      },
      mistakes: [
        { en: "Building a ring as `max(circle(r1), -circle(r0))`: that is not an exact distance outside; use this.", ko: "`max(circle(r1), -circle(r0))`로 고리를 만든다. 바깥에서 정확한 거리가 아니다. 이 조각을 쓴다." },
        { en: "Expecting `width` to be the half-width: it is the full thickness.", ko: "`width`를 반폭으로 생각한다. 전체 두께다." },
      ],
    },
  },

  "sdf.arc": {
    deps: ["coord.rotate2"],
    glsl: glsl`
float sdf_arc(vec2 p, float r, float width, float dir, float aperture) {
  // Turn the arc's middle onto +y, then fold the left half onto the right.
  p = coord_rotate2(p, 1.57079633 - dir);
  p.x = abs(p.x);
  vec2 sc = vec2(sin(aperture), cos(aperture));
  float d = (sc.y * p.x > sc.x * p.y) ? length(p - sc * r) : abs(length(p) - r);
  return d - 0.5 * width;
}
`,
    doc: {
      summary: { en: "Signed distance to an arc with round caps: progress rings, gauges, partial outlines.", ko: "끝이 둥근 호까지의 부호 거리. 진행 고리, 게이지, 일부만 그린 외곽선." },
      signatures: ["float sdf_arc(vec2 p, float r, float width, float dir, float aperture)"],
      params: [
        { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
        { name: "r, width", range: "≥ 0", text: { en: "Radius of the middle line and thickness.", ko: "가운데 선의 반지름과 두께." } },
        { name: "dir", range: "radians", text: { en: "Direction of the arc's middle, counter-clockwise from +x.", ko: "호 가운데의 방향. +x에서 반시계 방향." } },
        { name: "aperture", range: "0–π", text: { en: "Half the arc's angle: π is a full ring.", ko: "호 각도의 절반. π면 온전한 고리다." } },
      ],
      returns: { range: "≥ −width/2", text: { en: "Negative inside the stroke.", ko: "선 안쪽은 음수." } },
      ops: { en: "One rotation, one sin/cos pair, one length", ko: "회전 1회, sin/cos 1쌍, length 1회" },
      example: {
        kind: "shape",
        glsl: glsl`float t = fract(c.time * 0.2);
return sdf_arc(c.px - 0.5 * c.res, 0.3 * min(c.res.x, c.res.y), 10.0, 1.5708 - 3.14159 * t, 3.14159 * t);`,
      },
      mistakes: [
        { en: "Passing the full angle as `aperture`: the arc comes out twice as long.", ko: "전체 각도를 `aperture`로 넘긴다. 호가 두 배로 길어진다." },
        { en: "Drawing a progress ring that starts at 12 o'clock with `dir = π/2`: the middle sits there, so it grows both ways. Set `dir = π/2 − aperture`.", ko: "12시에서 시작하는 진행 고리를 `dir = π/2`로 그린다. 가운데가 12시에 있어 양쪽으로 자란다. `dir = π/2 − aperture`로 둔다." },
      ],
    },
  },

  "sdf.box": {
    deps: [],
    glsl: glsl`
float sdf_box(vec2 p, vec2 halfSize) {
  vec2 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
`,
    doc: {
      summary: { en: "Exact signed distance to an axis-aligned rectangle.", ko: "축에 맞춘 직사각형까지의 정확한 부호 거리." },
      signatures: ["float sdf_box(vec2 p, vec2 halfSize)"],
      params: [
        { name: "p", range: "any", text: { en: "The point relative to the center.", ko: "중심 기준의 점." } },
        { name: "halfSize", range: "≥ 0", text: { en: "Half the width and height.", ko: "너비와 높이의 절반." } },
      ],
      returns: { range: "≥ −min(halfSize)", text: { en: "Negative inside; exact outside, including near corners.", ko: "안쪽은 음수. 모서리 근처를 포함해 바깥에서 정확하다." } },
      ops: { en: "One length, a few max/min", ko: "length 1회, max/min 몇 회" },
      example: {
        kind: "shape",
        glsl: glsl`return sdf_box(c.px - 0.5 * c.res, vec2(0.3, 0.2) * c.res);`,
      },
      mistakes: [
        { en: "Passing the full size: the box comes out twice as big.", ko: "전체 크기를 넘기면 상자가 두 배가 된다." },
        { en: "Rotating the box by rotating `halfSize`: rotate `p` instead (`coord_rotate2(p, -angle)`).", ko: "`halfSize`를 돌려서 상자를 돌린다. 대신 `p`를 돌린다(`coord_rotate2(p, -angle)`)." },
      ],
    },
  },

  "sdf.roundedBox": {
    deps: [],
    glsl: glsl`
float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii) {
  // radii follow CSS border-radius order: top-left, top-right, bottom-right, bottom-left (y up).
  vec2 side = p.x > 0.0 ? radii.yz : radii.xw;
  float r = p.y > 0.0 ? side.x : side.y;
  r = min(r, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float sdf_roundedBox(vec2 p, vec2 halfSize, float radius) {
  return sdf_roundedBox(p, halfSize, vec4(radius));
}
`,
    doc: {
      summary: {
        en: "Signed distance to a rectangle with rounded corners, one radius per corner in CSS order. Matches an element's `border-radius` when built from `c.px`.",
        ko: "모서리가 둥근 직사각형까지의 부호 거리. 모서리마다 반지름을 CSS 순서로 받는다. `c.px`로 만들면 요소의 `border-radius`와 맞는다.",
      },
      signatures: ["float sdf_roundedBox(vec2 p, vec2 halfSize, vec4 radii)", "float sdf_roundedBox(vec2 p, vec2 halfSize, float radius)"],
      params: [
        { name: "p", range: "any", text: { en: "The point relative to the center, y up.", ko: "중심 기준의 점. y는 위쪽." } },
        { name: "halfSize", range: "≥ 0", text: { en: "Half the width and height.", ko: "너비와 높이의 절반." } },
        { name: "radii", range: "0 … min(halfSize)", text: { en: "Top-left, top-right, bottom-right, bottom-left, like CSS; clamped to the box.", ko: "CSS처럼 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. 상자 크기로 잘린다." } },
      ],
      returns: { range: "≥ −min(halfSize)", text: { en: "Negative inside.", ko: "안쪽은 음수." } },
      ops: { en: "Two selects, one length", ko: "선택 2회, length 1회" },
      example: {
        kind: "shape",
        glsl: glsl`return sdf_roundedBox(c.px - 0.5 * c.res, 0.5 * c.res - 24.0, vec4(32.0, 32.0, 8.0, 8.0));`,
      },
      mistakes: [
        { en: "Using IQ's corner order: his radii go x = top-right, y = bottom-right, z = top-left, w = bottom-left. Pottery uses CSS order.", ko: "IQ의 모서리 순서(x 오른쪽 위, y 오른쪽 아래, z 왼쪽 위, w 왼쪽 아래)를 쓴다. Pottery는 CSS 순서다." },
        { en: "Forgetting that `c.px` has y up: top and bottom radii swap if you flip y yourself.", ko: "`c.px`의 y가 위쪽인 것을 잊는다. y를 직접 뒤집으면 위아래 반지름이 바뀐다." },
      ],
    },
  },

  "sdf.capsule": {
    deps: [],
    glsl: glsl`
vec2 sdf_segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}

float sdf_capsule(vec2 p, vec2 a, vec2 b, float r) {
  return sdf_segment(p, a, b).x - r;
}
`,
    doc: {
      summary: {
        en: "Signed distance to a capsule (a thick segment with round ends); `sdf_segment` also returns where along the segment the closest point is.",
        ko: "캡슐(끝이 둥근 두꺼운 선분)까지의 부호 거리. `sdf_segment`는 가장 가까운 점이 선분의 어디에 있는지도 돌려준다.",
      },
      signatures: ["float sdf_capsule(vec2 p, vec2 a, vec2 b, float r)", "vec2 sdf_segment(vec2 p, vec2 a, vec2 b)"],
      params: [
        { name: "a, b", range: "any", text: { en: "End points; equal points make a circle.", ko: "양 끝점. 두 점이 같으면 원이 된다." } },
        { name: "r", range: "≥ 0", text: { en: "Radius (half the thickness).", ko: "반지름(두께의 절반)." } },
      ],
      returns: { range: "capsule ≥ −r; segment: x ≥ 0, y 0–1", text: { en: "Capsule: negative inside. Segment: (distance, position from a = 0 to b = 1).", ko: "캡슐: 안쪽은 음수. 선분: (거리, a = 0에서 b = 1까지의 위치)." } },
      ops: { en: "Two dots, one length", ko: "dot 2회, length 1회" },
      example: {
        kind: "shape",
        glsl: glsl`vec2 a = c.res * vec2(0.25, 0.4);
vec2 b = c.res * vec2(0.75, 0.6);
return sdf_capsule(c.px, a, b, 18.0);`,
      },
      mistakes: [
        { en: "Drawing a polyline as many capsules with `+`: union is `min`, not a sum.", ko: "꺾은선을 캡슐 여러 개의 `+`로 그린다. 합집합은 합이 아니라 `min`이다." },
        { en: "Tapering by lerping `r` outside: use `sdf_segment(...).y` to pick the radius along the segment.", ko: "선분 밖에서 `r`을 보간해 두께를 줄인다. `sdf_segment(...).y`로 선분 위치에 맞는 반지름을 고른다." },
      ],
    },
  },

  "sdf.smin": {
    deps: [],
    glsl: glsl`
vec2 sdf_smin2(float a, float b, float k) {
  // The two distances blend where they differ by less than 4k.
  float reach = 4.0 * k;
  float h = max(reach - abs(a - b), 0.0) / max(reach, 1e-12);
  float w = h * h;
  // Lowered by w·k: by k where a = b. Half of that would leave a crease there (slopes 0.75 and 0.25).
  return vec2(min(a, b) - w * k, a < b ? 0.5 * w : 1.0 - 0.5 * w);
}

float sdf_smin(float a, float b, float k) {
  return sdf_smin2(a, b, k).x;
}
`,
    doc: {
      summary: {
        en: "Smooth minimum: a union of two distances that melts them together over a blend width k. `sdf_smin2` also returns how much of b to mix into a's color.",
        ko: "부드러운 최솟값. 두 거리의 합집합을 폭 k에 걸쳐 녹여 붙인다. `sdf_smin2`는 a의 색에 b의 색을 얼마나 섞을지도 돌려준다.",
      },
      signatures: ["float sdf_smin(float a, float b, float k)", "vec2 sdf_smin2(float a, float b, float k)"],
      params: [
        { name: "a, b", range: "distances", text: { en: "Two signed distances in the same units.", ko: "같은 단위의 두 부호 거리." } },
        { name: "k", range: "≥ 0, units of a and b", text: { en: "How far the join is rounded: the union grows by k where the two distances are equal, and they blend wherever they differ by less than 4k. 0 is a plain `min`.", ko: "이음매를 둥글리는 정도. 두 거리가 같은 곳에서 합집합이 k만큼 자라고, 두 거리의 차가 4k보다 작은 곳에서 섞인다. 0이면 그냥 `min`." } },
      ],
      returns: { range: "≤ min(a, b)", text: { en: "smin: the blended distance. smin2.y: 0 = a's color, 1 = b's.", ko: "smin: 섞인 거리. smin2.y: 0이면 a의 색, 1이면 b의 색." } },
      ops: { en: "A few multiply-adds", ko: "곱셈·덧셈 몇 회" },
      example: {
        kind: "shape",
        glsl: glsl`vec2 p = c.px - 0.5 * c.res;
float r = 0.15 * min(c.res.x, c.res.y);
float a = sdf_circle(p - vec2(-0.6 * r + 0.5 * r * sin(c.time), 0.0), r);
float b = sdf_circle(p - vec2(0.6 * r, 0.0), r);
return sdf_smin(a, b, 0.4 * r);`,
      },
      mistakes: [
        { en: "Expecting order not to matter with three or more shapes: quadratic smin is not associative; blend in a fixed order.", ko: "도형이 셋 이상이어도 순서가 상관없다고 생각한다. 2차 smin은 결합 법칙이 성립하지 않는다. 정해진 순서로 섞는다." },
        { en: "Giving k in a different unit from the distances (uv vs px): the blend disappears or swallows everything.", ko: "k를 거리와 다른 단위(uv와 px)로 준다. 섞임이 사라지거나 전부를 삼킨다." },
      ],
      credit: "Quadratic smooth minimum with k normalized to the blend width, after Inigo Quilez, \"smooth minimum\" (iquilezles.org/articles/smin).",
    },
  },

  "sdf.aastep": {
    deps: [],
    glsl: glsl`
float sdf_aastep(float edge, float x) {
  float w = max(0.5 * fwidth(x), 1e-6);
  return smoothstep(edge - w, edge + w, x);
}

float sdf_fill(float d) {
  return 1.0 - sdf_aastep(0.0, d);
}

float sdf_stroke(float d, float width) {
  return 1.0 - sdf_aastep(0.5 * width, abs(d));
}

float sdf_fillPx(float dpx) {
  return clamp(0.5 - dpx, 0.0, 1.0);
}
`,
    doc: {
      summary: {
        en: "Antialiased step: a one-pixel smooth edge at any scale, measured with `fwidth`. `sdf_fill`/`sdf_stroke` turn a distance into coverage; `sdf_fillPx` does it without derivatives when the distance is already in pixels.",
        ko: "안티에일리어싱 계단. `fwidth`로 재서 어느 배율에서든 1픽셀 폭의 부드러운 경계를 만든다. `sdf_fill`/`sdf_stroke`는 거리를 덮임 정도로 바꾸고, 거리가 이미 픽셀 단위면 `sdf_fillPx`가 미분 없이 한다.",
      },
      signatures: ["float sdf_aastep(float edge, float x)", "float sdf_fill(float d)", "float sdf_stroke(float d, float width)", "float sdf_fillPx(float dpx)"],
      params: [
        { name: "edge, x", range: "any", text: { en: "Threshold and value: any smooth field (a distance, a noise, a metaball sum).", ko: "임곗값과 값. 거리, 노이즈, 메타볼 합 등 매끄러운 필드면 된다." } },
        { name: "d", range: "signed distance", text: { en: "Negative inside.", ko: "안쪽이 음수." } },
        { name: "dpx", range: "device px", text: { en: "A distance already in device pixels.", ko: "이미 장치 픽셀 단위인 거리." } },
      ],
      returns: { range: "0–1", text: { en: "Coverage: 0 below the edge, 1 above (fill: 1 inside).", ko: "덮임 정도. 경계 아래는 0, 위는 1(fill은 안쪽이 1)." } },
      ops: { en: "One fwidth, one smoothstep", ko: "fwidth 1회, smoothstep 1회" },
      example: {
        kind: "generator",
        glsl: glsl`float d = sdf_circle(coord_aspect(c.uv, c.aspect), 0.35);
float ring = sdf_stroke(d, 0.02);
return vec4(vec3(0.15) + vec3(0.6, 0.7, 1.0) * sdf_fill(d) * 0.4 + vec3(ring), 1.0);`,
      },
      mistakes: [
        { en: "Calling it inside an `if` that differs between neighbouring pixels: `fwidth` is undefined there and the edge breaks into blocks. Compute it first, branch after.", ko: "이웃 픽셀끼리 결과가 다른 `if` 안에서 부른다. 거기서는 `fwidth`가 정의되지 않아 경계가 블록으로 깨진다. 먼저 계산하고 나중에 분기한다." },
        { en: "Using `step`: hard edges alias, and MSAA is off on effect canvases.", ko: "`step`을 쓴다. 딱딱한 경계는 계단이 지고, 효과 캔버스는 MSAA가 꺼져 있다." },
        { en: "Writing `smoothstep(b, a, x)` with b > a to invert: GLSL leaves that undefined. Use `1.0 - smoothstep(a, b, x)`.", ko: "뒤집으려고 b > a인 `smoothstep(b, a, x)`를 쓴다. GLSL에서는 정의되지 않는다. `1.0 - smoothstep(a, b, x)`를 쓴다." },
      ],
    },
  },

  "sdf.capsuleTrail": {
    deps: ["sdf.capsule"],
    glsl: glsl`
float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius) {
  float d = 1e9;
  float segments = float(max(count - 1, 1));
  for (int i = 0; i < 15; i++) {
    if (i + 1 >= count) break;
    vec2 s = sdf_segment(p, points[i], points[i + 1]);
    float t = (float(i) + s.y) / segments;
    d = min(d, s.x - mix(headRadius, tailRadius, t));
  }
  return d;
}
`,
    doc: {
      summary: {
        en: "Distance to a trail through up to 16 points (a pointer's ring buffer, newest first), tapering from the head radius to the tail radius.",
        ko: "최대 16개 점(포인터 링버퍼, 최신이 먼저)을 잇는 꼬리까지의 거리. 머리 반지름에서 꼬리 반지름으로 가늘어진다.",
      },
      signatures: ["float sdf_capsuleTrail(vec2 p, vec2 points[16], int count, float headRadius, float tailRadius)"],
      params: [
        { name: "points", range: "any", text: { en: "Newest first. The runtime's pointer trail fills them.", ko: "최신 점이 먼저. 런타임의 포인터 트레일이 채운다." } },
        { name: "count", range: "1–16", text: { en: "Points in use; 1 draws a circle.", ko: "쓰는 점의 수. 1이면 원을 그린다." } },
        { name: "headRadius, tailRadius", range: "≥ 0", text: { en: "Radius at the newest and the oldest point.", ko: "가장 새 점과 가장 오래된 점의 반지름." } },
      ],
      returns: { range: "signed distance", text: { en: "Negative inside the trail; 1e9 when count is 0.", ko: "꼬리 안쪽은 음수. count가 0이면 1e9." } },
      ops: { en: "`count − 1` segment distances (up to 15)", ko: "선분 거리 `count − 1`회(최대 15)" },
      example: {
        kind: "shape",
        glsl: glsl`vec2 pts[16];
for (int i = 0; i < 16; i++) {
  float t = c.time - float(i) * 0.05;
  pts[i] = 0.5 * c.res + 0.3 * c.res * vec2(cos(t * 1.3), sin(t * 2.1));
}
return sdf_capsuleTrail(c.px, pts, 16, 24.0, 2.0);`,
      },
      mistakes: [
        { en: "Storing the oldest point first: the trail then tapers the wrong way.", ko: "가장 오래된 점을 먼저 넣는다. 꼬리가 반대로 가늘어진다." },
        { en: "Recording a point every frame: at 60 fps 16 points cover a quarter second. Record by distance moved.", ko: "프레임마다 점을 기록한다. 60fps에서 16개는 0.25초 분량이다. 움직인 거리 기준으로 기록한다." },
      ],
    },
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
