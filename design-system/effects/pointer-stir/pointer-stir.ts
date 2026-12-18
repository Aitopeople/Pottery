import { defineEffect, layer, trailIn } from "@/lib/effects";

/**
 * Pointer stir: the pointer drags the layers below it like a finger through paint. The runtime's pointer trail
 * (16 points, newest first, recorded by distance moved) is a chain of capsules; each pixel near a segment is
 * pushed along that segment's direction of motion and turned a little around it, by a weight that falls off with
 * distance (gaussian over `radius`) and with the segment's age. Nothing happens without a fine pointer: on touch
 * and under reduced motion the trail is empty and the warp is the identity. Spec: effect.md.
 */
export const pointerStir = defineEffect({
  name: "pointer-stir",
  kind: "warp",
  tier: "T1",
  description: { en: "The pointer drags the layers below like a finger through paint", ko: "포인터가 아래 레이어를 손가락으로 물감을 휘젓듯 끌고 간다" },
  mood: ["playful", "fluid", "interactive"],
  props: {
    radius: { type: "number", default: 90, range: [8, 400], step: 1, description: { en: "Reach of the stir around the path, in CSS px", ko: "경로 둘레로 휘젓는 범위(CSS px)" } },
    strength: { type: "number", default: 0.6, range: [0, 2], step: 0.05, bindable: ["scroll", "intro"] },
    swirl: { type: "number", default: 0.35, range: [-1, 1], step: 0.05, description: { en: "Turn around the path; the sign picks the direction", ko: "경로 둘레로 도는 정도. 부호가 방향을 정한다" } },
    life: { type: "number", default: 900, range: [100, 4000], step: 50, description: { en: "ms before a point of the path stops stirring", ko: "경로의 점이 휘젓기를 멈추기까지의 ms" } },
  },
  uses: ["sdf.capsule"],
  extra: { points: { type: "vec4[]", size: 16 }, count: { type: "int" } },
  cpuInput: "pointer",
  cpu: (props, frame, state) => {
    const trail = trailIn(state);
    trail.step(frame.pointer, frame.res, frame.dt, 12, props.life);
    if (trail.count > 1) frame.requestFrame?.();
    return { points: trail.uniform(), count: trail.count };
  },
  glsl: /* glsl */ `
vec2 effect(Ctx c, vec2 uv) {
  vec2 push = vec2(0.0);
  float weight = 0.0;
  for (int i = 0; i < 15; i++) {
    if (i + 1 >= x_count) break;
    vec4 a = x_points[i];
    vec4 b = x_points[i + 1];
    vec2 motion = a.xy - b.xy;
    float len = length(motion);
    if (len < 0.5) continue;
    vec2 s = sdf_segment(c.px, b.xy, a.xy);
    float age = mix(b.z, a.z, s.y);
    float w = exp(-(s.x * s.x) / (p_radius * p_radius)) * (1.0 - age) * (1.0 - age);
    vec2 dir = motion / len;
    vec2 across = vec2(-dir.y, dir.x);
    // The swirl pushes each side of the path away from it, by how far the pixel is to that side; it goes to 0 on the
    // path itself, so the two sides never tear apart along it.
    float side = clamp(dot(c.px - mix(b.xy, a.xy, s.y), across) / (0.35 * p_radius), -1.0, 1.0);
    push += (dir + across * side * p_swirl) * w;
    weight += w;
  }
  // Sample from behind the motion: what was there is carried forward.
  // Overlapping capsules must not multiply the displacement by the sample count.
  return uv - push * (p_strength * 0.85 * p_radius / (1.0 + weight)) / c.res;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<PointerStir />` above the layers it stirs. */
export const PointerStir = layer(pointerStir);
