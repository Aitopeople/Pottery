import * as React from "react";
import { Toggle } from "@/components/ui/toggle";
import { sample } from "@/lib/sample";
import { useReducedMotionPreference } from "@/lib/motion";
import { EffectCanvas, defineEffect, layer, registerScene } from "./index";

const StudyScene = React.createContext<string | undefined>(undefined);

/** Use the study's scroll range when present, otherwise keep the canvas's own range. */
export function StudyCanvas(props: React.ComponentProps<typeof EffectCanvas>) {
  const scene = React.useContext(StudyScene);
  return <EffectCanvas scene={scene} {...props} />;
}

/** A binding needs real scroll travel even when the sample fits in the window. */
export function ScrollStudy({ children, velocity = false }: { children: React.ReactNode; velocity?: boolean }) {
  const scene = React.useId();
  const track = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPreference(track);
  const [fits, setFits] = React.useState(false);
  const pinned = fits && !reduced;
  React.useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setFits(el.offsetHeight <= window.innerHeight);
    measure();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  React.useLayoutEffect(() => {
    if (track.current) return registerScene(scene, track.current, pinned ? "pin" : "pass");
  }, [scene, pinned]);

  return (
    <div ref={track} data-effect-scroll={pinned ? "pin" : "pass"} className={pinned ? "min-h-[200vh] w-full" : "w-full"}>
      <div ref={stage} className={pinned ? "sticky top-0 flex w-full flex-col gap-sm" : "flex w-full flex-col gap-sm"}>
        {!reduced && <p className="text-body-sm text-fg-subtle">
          {velocity
            ? sample({ en: "Scroll quickly to see the effect, then stop.", ko: "빠르게 스크롤한 뒤 멈춰 보세요." })
            : sample({ en: "Scroll to change the effect.", ko: "스크롤해서 효과의 변화를 확인하세요." })}
        </p>}
        <StudyScene.Provider value={scene}>{children}</StudyScene.Provider>
      </div>
    </div>
  );
}

// Story-only test images. The field stays still while a filter changes. No remote asset, second
// canvas, or background animation that could conceal a broken filter or keep its clock running.
const palette = ["--color-surface", "--color-surface-inverse", "--color-glow-1", "--color-glow-2", "--color-glow-3"] as const;
function study(name: string, glsl: string) {
  return layer(defineEffect({
    name: "study-" + name,
    kind: "generator",
    tier: "T1",
    description: { en: "A stationary sample for comparing layers", ko: "레이어를 비교하는 정지 예제" },
    props: { colors: { type: "colors", default: palette, min: 5, max: 5 } },
    uses: ["coord.aspect", "color.oklab"],
    glsl: `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec3 ink = color_oklabToLinear(p_colors[0].x < p_colors[1].x ? p_colors[0].xyz : p_colors[1].xyz);
  vec3 paper = color_oklabToLinear(p_colors[0].x > p_colors[1].x ? p_colors[0].xyz : p_colors[1].xyz);
  vec3 blue = color_oklabToLinear(p_colors[2].xyz);
  vec3 amber = color_oklabToLinear(p_colors[3].xyz);
  vec3 jade = color_oklabToLinear(p_colors[4].xyz);
  ${glsl}
}
`,
  }));
}

// Thin, neutral specular edges against dark glass make the direction and width of RGB shifts visible.
const Lens = study("lens", `
  vec2 q = vec2(0.88 * p.x + 0.475 * p.y, -0.475 * p.x + 0.88 * p.y);
  vec3 col = ink * 0.55 + blue * 0.025 * exp(-5.0 * dot(q,q));
  float aa = max(fwidth(q.y), 0.001);
  for (int i = 0; i < 9; i++) {
    float k = float(i) - 4.0;
    vec2 v = vec2(q.x - 0.10 * k, q.y + 0.023 * k);
    v.x += 0.22 * v.y;
    float d = length(v * vec2(1.75, 1.0)) - 0.30 + 0.005 * k;
    float shine = 0.5 + 0.5 * sin(9.0 * v.y + k * 0.5 + v.x * 14.0);
    float rim = 1.0 - smoothstep(0.001, 0.001 + 1.4 * aa, abs(d));
    float interior = 1.0 - smoothstep(-aa, aa, d);
    col *= 1.0 - interior * 0.25;
    col += (0.24 + shine * 0.72) * (rim + 0.18 * exp(-abs(d) * 66.0)) * paper;
    col += interior * (0.06 + 0.10 * shine) * mix(blue, paper, shine * 0.32) * exp(-abs(d) * 12.0);
  }
  return vec4(col, 1.0);
`);

// Bright crest, dark centre, faint reflection. The halo outside the crest must come from Bloom.
const Halo = study("halo", `
  float y = p.y + 0.19;
  float ripple = sin(y * 197.0 + sin(p.x * 47.0)) + sin(y * 322.0 + 2.5 * cos(p.x * 31.0));
  float water = 1.0 - smoothstep(-0.004, 0.0, y);
  vec2 v = vec2(p.x, abs(y) - 0.16);
  v.x += water * ripple * (0.008 - 0.18 * y);
  float d = length(v) - 0.288;
  float aa = max(fwidth(p.y), 0.001);
  float edge = 1.0 - smoothstep(0.006, 0.006 + aa * 1.8, abs(d));
  float crescent = 1.0 - smoothstep(0.0, 0.07, abs(d + 0.018 * v.x));
  float base = 0.5 + 0.5 * sin(8.0 * v.x + 2.4 * v.y);
  vec3 tint = mix(blue * 1.8, amber * 3.5, base);
  vec3 light = (mix(tint, paper, 0.52) * edge * 2.5 + tint * 0.23 * crescent);
  float reflection = (0.33 + 0.12 * ripple) * exp(6.0 * y);
  float horizon = exp(-abs(y) * 480.0 - abs(p.x) * 2.5);
  return vec4(0.42 * ink + 0.015 * blue + tint * horizon * 0.45 + light * mix(1.0, reflection, water), 1.0);
`);

// A tonal range from sun to shadow, plus slopes and reflection lines for sampling tests.
const Lake = study("lake", `
  float y = p.y + 0.18;
  float water = 1.0 - smoothstep(-0.006, 0.0, y);
  float waves = sin(274.0 * y + sin(p.x * 27.0)) * cos(p.x * 14.0 + 148.0 * y);
  vec2 q = vec2(p.x, abs(y) + water * waves * (0.005 - 0.12 * y));
  float d = length(q - vec2(0.19, 0.266));
  vec3 light = mix(blue, paper, 0.36) + mix(amber, paper, 0.44) * exp(-d * 4.0);
  vec3 col = mix(light, blue * 0.23 + ink, smoothstep(0.1, 0.77, q.y));
  float aa = max(fwidth(p.y), 0.001);
  col = mix(col, paper, 1.0 - smoothstep(0.139, 0.139 + aa, d));
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float t = q.x * (4.0 + k) + 2.3 * k;
    float ridge = 0.12 - 0.047 * k + 0.076 * sin(t) + 0.014 * sin(t * 4.0) + 0.006 * sin(t * 9.0) + (0.22 + k * 0.021) * abs(q.x);
    vec3 rock = mix(blue, jade * 0.37, 0.18 * k);
    vec3 shade = mix(ink, rock + paper * 0.19, (4.0 - k) * 0.18);
    col = mix(col, shade, 1.0 - smoothstep(ridge, ridge + aa, q.y));
  }
  col = mix(col, col * 0.46 + 0.055 * blue + 0.046 * (1.0 + waves) * paper, water);
  return vec4(col, 1.0);
`);

/** Reserve a separate strip for wrapping copy, even at twice the font size. */
export function EffectHero({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="isolate flex w-full flex-col items-center overflow-hidden rounded-xl bg-surface">
      <div className="relative h-[19rem] w-full">
        <EffectCanvas className="absolute inset-0">{children}</EffectCanvas>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-surface to-transparent" />
      </div>
      <div className="flex max-w-(--container-sm) flex-col items-center gap-md px-lg pb-2xl text-center break-keep [overflow-wrap:anywhere]">
        <h1 className="text-display-md font-semibold text-balance text-fg">{title}</h1>
        <p className="text-body-lg text-pretty text-fg">{body}</p>
      </div>
    </section>
  );
}

const sources = { lens: Lens, halo: Halo, lake: Lake };

// Static, token-only illustrations for these three studies. They identify the subject
// when a filter cannot run, without claiming to show its rendered output.
function StudyPoster({ source }: { source: keyof typeof sources }) {
  const id = React.useId();
  const ink = "light-dark(var(--color-surface-inverse), var(--color-surface))";
  const paper = "light-dark(var(--color-surface), var(--color-surface-inverse))";
  return (
    <svg aria-hidden data-study-poster={source} className="pointer-events-none absolute inset-0 size-full"
      viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <linearGradient id={id} x1="0" x2={source === "lake" ? 0 : 1} y2={source === "lake" ? 1 : 0}>
          <stop stopColor="var(--color-glow-1)" />
          <stop offset=".52" stopColor={paper} />
          <stop offset="1" stopColor="var(--color-glow-2)" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={ink} />
      {source === "lens" ? (
        <g transform="translate(320 180) rotate(-21)" stroke={`url(#${id})`} strokeWidth="1.7">
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} transform={`translate(${(i - 4) * 43} 0) rotate(-35)`} rx="62" ry={112 - i * 2} fill={ink} fillOpacity=".22" />
          ))}
        </g>
      ) : source === "halo" ? (
        <g stroke={`url(#${id})`}>
          <path d="M235 248 A104 104 0 1 1 405 248" strokeWidth="6" />
          <path d="M0 248H640" />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${220 - i * 2} ${255 + i * 7}h${25 + i % 3 * 6} M${391 + i} ${255 + i * 7}h${32 - i % 4 * 5}`}
              strokeWidth="2" opacity={0.62 - 0.04 * i} />
          ))}
        </g>
      ) : (
        <>
          <rect width="640" height="360" fill={`url(#${id})`} opacity=".74" />
          <circle cx="384" cy="145" r="49" fill={paper} />
          <path d="M0 72L103 126L171 111L328 194L484 156L557 167L640 103V360H0Z" fill={ink} opacity=".5" />
          <path d="M0 160L90 185L160 171L343 216L532 190L640 132V360H0Z" fill={ink} opacity=".72" />
          <path d="M0 244H640 M296 267H433 M351 278H440 M325 292H402 M365 312H461" stroke={paper} opacity=".47" />
        </>
      )}
    </svg>
  );
}

/** Keep the controls and caption out of the image, including on a narrow screen. */
export function EffectStudy({ source = "lake", heading, children }: { source?: keyof typeof sources; heading: string; children: React.ReactNode }) {
  const [original, setOriginal] = React.useState(false);
  const [available, setAvailable] = React.useState(false);
  // A notification that the first frame is ready must not rebuild the scene.
  const layers = React.useMemo(() => {
    const Field = sources[source];
    return <><Field />{!original && children}</>;
  }, [source, original, children]);
  return (
    <figure className="flex w-full flex-col gap-sm" data-effect-study={source}>
      <div className="relative isolate aspect-16/9 min-h-[14rem] w-full overflow-hidden rounded-xl bg-surface-subtle">
        <StudyCanvas className="absolute inset-0" onAvailabilityChange={setAvailable}>
          {layers}
        </StudyCanvas>
        {!available && <StudyPoster source={source} />}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-sm">
        <h2 className="text-body-md font-medium text-fg">{available ? heading : sample({ en: "Static illustration", ko: "정지 이미지" })}</h2>
        <Toggle pressed={original} disabled={!available} onPressedChange={setOriginal}>{sample({ en: "Show source", ko: "원본 보기" })}</Toggle>
      </figcaption>
    </figure>
  );
}
