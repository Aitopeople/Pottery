import { useState } from "react";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";
import { ArtStage, type Artwork, type ArtTools } from "./art-stage";

export default {
  title: "Recipes/Art stage",
  tags: ["immersive"],
};

const boatName = () => sample({ en: "A paper boat on a swell", ko: "물결 위의 종이배" });

/** The same boat as a still, for the time before the first frame and for a page without a canvas. */
const BoatStill = () => (
  <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" className="size-full">
    <rect width="640" height="320" className="fill-surface-subtle" />
    <path d="M250 190h140l-26 40h-88z M320 104l44 86h-88z" className="fill-surface-raised stroke-line-strong" strokeWidth="2" />
    <path d="M0 226q80-22 160 0t160 0 160 0 160 0v94H0z" className="fill-primary" />
  </svg>
);

/** Drawn in 2D. `storm` is read on every frame; the swell grows over a second instead of jumping. */
function drawBoat({ context: g, color }: ArtTools<CanvasRenderingContext2D>): Artwork<{ storm: boolean }> {
  const css = (token: `--color-${string}`) => `rgb(${color(token).slice(0, 3).map((v) => Math.round(v * 255)).join(" ")})`;
  const paper = css("--color-surface-raised");
  const edge = css("--color-line-strong");
  const sky = css("--color-surface-subtle");
  const sea = css("--color-primary");
  let swell = 0.3;
  return {
    frame({ time, delta, width, height, scale, still, values }) {
      const goal = values.storm ? 1 : 0.3;
      swell = still ? goal : swell + Math.sign(goal - swell) * Math.min(Math.abs(goal - swell), delta * 0.7);
      const wave = (x: number) => Math.sin(x / 90 + time * 1.4) * 26 * swell + Math.sin(x / 41 - time) * 9 * swell;
      const mid = width / 2;
      const level = height * 0.7;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.fillStyle = sky;
      g.fillRect(0, 0, width, height);
      g.save();
      g.translate(mid, level + wave(mid) - 4);
      g.rotate(Math.atan2(wave(mid + 40) - wave(mid - 40), 80));
      g.fillStyle = paper;
      g.strokeStyle = edge;
      g.lineWidth = 2;
      for (const shape of [[[0, -122], [44, -36], [-44, -36]], [[-70, -36], [70, -36], [44, 6], [-44, 6]]]) {
        g.beginPath();
        for (const [x, y] of shape) g.lineTo(x, y);
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.restore();
      g.fillStyle = sea;
      g.beginPath();
      g.moveTo(0, height);
      for (let x = 0; x <= width + 8; x += 8) g.lineTo(x, level + wave(x));
      g.lineTo(width, height);
      g.fill();
      return swell !== goal;
    },
  };
}

const Boat = () => {
  const [storm, setStorm] = useState(false);
  return (
    <section className="flex w-full max-w-(--container-lg) flex-col gap-md">
      <ArtStage context="2d" draw={drawBoat} values={{ storm }} label={boatName()} fallback={<BoatStill />} className="h-[20rem] w-full overflow-clip rounded-lg" />
      <Button variant="secondary" aria-pressed={storm} onClick={() => setStorm(!storm)} className="self-start">
        {sample({ en: "Storm", ko: "폭풍" })}
      </Button>
    </section>
  );
};

export const Default = { render: () => <Boat /> };

/** The clock stands still; the switch still changes the picture, at once. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce" className="w-full">
      <Boat />
    </div>
  ),
};

const VERTEX = `#version 300 es
uniform float turn, aspect; out vec3 tone; uniform vec3 base;
const int F[36] = int[36](0,1,3,0,3,2, 5,4,6,5,6,7, 4,0,2,4,2,6, 1,5,7,1,7,3, 2,3,7,2,7,6, 4,5,1,4,1,0);
const vec3 N[6] = vec3[6](vec3(0,0,-1), vec3(0,0,1), vec3(-1,0,0), vec3(1,0,0), vec3(0,1,0), vec3(0,-1,0));
void main() {
  int c = F[gl_VertexID];
  vec3 p = vec3(c & 1, (c >> 1) & 1, c >> 2) - 0.5, n = N[gl_VertexID / 6];
  float s = sin(turn), k = cos(turn);
  mat3 m = mat3(1, 0, 0, 0, 0.84, 0.54, 0, -0.54, 0.84) * mat3(k, 0, -s, 0, 1, 0, s, 0, k);
  p = m * p; n = m * n;
  tone = base * (0.5 + 0.5 * max(dot(n, normalize(vec3(-0.5, 0.8, 0.6))), 0.0));
  gl_Position = vec4(p.x * 1.2 / aspect, p.y * 1.2, -p.z * 0.3, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float; in vec3 tone; out vec4 color;
void main() { color = vec4(tone, 1.0); }`;

/** Drawn in WebGL: a solid the effect catalog has no layer for. */
function drawCrate({ context: gl, color }: ArtTools<WebGL2RenderingContext>): Artwork<undefined> {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(gl.getUniformLocation(program, "base"), color("--color-primary").slice(0, 3));
  const turn = gl.getUniformLocation(program, "turn");
  const aspect = gl.getUniformLocation(program, "aspect");
  return {
    frame({ time, width, height }) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(turn, 0.6 + time * 0.5);
      gl.uniform1f(aspect, width / height);
      gl.drawArrays(gl.TRIANGLES, 0, 36);
    },
    dispose: () => gl.deleteProgram(program),
  };
}

const CrateStill = () => (
  <svg viewBox="0 0 320 320" className="size-full">
    <path d="M160 70l92 46v96l-92 50-92-50v-96z" className="fill-primary" />
  </svg>
);

export const Solid = {
  render: () => <ArtStage context="webgl2" draw={drawCrate} label={sample({ en: "A crate turning slowly", ko: "천천히 도는 상자" })} fallback={<CrateStill />} className="h-[20rem] w-full max-w-(--container-lg)" />,
};

const refuse = (): Artwork<undefined> => {
  throw new Error("story: a drawing that cannot start");
};

/** What a reader without a GPU, or after an error in the drawing, sees. The console says what went wrong. */
export const Fallback = {
  render: () => <ArtStage context="2d" draw={refuse} label={boatName()} fallback={<BoatStill />} className="h-[20rem] w-full max-w-(--container-lg) overflow-clip rounded-lg" />,
};

/** Tab reaches the pause toggle; Enter stops the clock on its frame. */
export const Keyboard = {
  render: () => <Boat />,
  keyboardFlow: () => [
    { press: "Tab" },
    { expectFocus: { role: "button", name: sample({ en: "Pause animation", ko: "애니메이션 일시정지" }), pressed: false } },
    { press: "Enter" },
    { expectFocus: { role: "button", name: sample({ en: "Pause animation", ko: "애니메이션 일시정지" }), pressed: true } },
  ],
};
