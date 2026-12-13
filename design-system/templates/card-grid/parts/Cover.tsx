import { useId } from "react";

// Original, local artwork for the example records. The images never carry a label or a state.
const ink = "var(--color-fg)";
const paper = "var(--color-surface)";
const blue = "var(--color-graphic-1)";
const sky = "var(--color-decor-2)";
const red = "var(--color-danger)";
const mint = "var(--color-decor-3)";
const forest = "var(--color-success-fg)";
const cream = "var(--color-warning-subtle)";
const peach = "var(--color-warning-line)";
const repeat = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join(" ");

// A broken ridgeline of conifers. Use one path per ridge, including at large grid sizes.
function ridge(height: number, slope: number, size: number) {
  return "M-5 190 " + repeat(166, i => {
    const x = i * 2 - 5;
    const y = Math.round(height + slope * x + 6 * Math.sin(i / 13) + 2 * Math.sin(i / 3));
    const h = Math.round(size * (1 + 0.43 * Math.sin(i * 83) + 0.36 * Math.cos(i * 22)));
    return `L${x} ${y}l1 -${h}l1 ${h}`;
  }) + "L330 200Z";
}
const ridges = [ridge(72, 0.26, 5), ridge(165, -0.2, 10), ridge(86, 0.53, 20), ridge(228, -0.28, 29)];
const waves = repeat(46, i => `M-5 ${i * 4}C80 ${170-i*2} 190 ${-135+i*6} 325 ${100+i*2}`);

export function Cover({ art }: { art: number }) {
  const id = useId();
  const backgrounds = [blue, cream, peach, ink, mint, paper];
  const ground = backgrounds[art] ?? sky;
  const gradient = `url(#${id})`;
  return (
    <svg aria-hidden="true" className="size-full" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2={art === 1 ? "0" : "1"} y2="1">
          <stop stopColor={art === 1 ? mint : paper} />
          <stop offset=".47" stopColor={art === 1 ? cream : sky} />
          <stop offset="1" stopColor={art === 1 ? mint : blue} />
        </linearGradient>
      </defs>
      <path fill={ground} d="M0 0H320V180H0Z" />
      {art === 0 && (
        <g transform="translate(160 90) rotate(-26)">
          {Array.from({ length: 72 }, (_, i) => {
            const t = i * Math.PI / 36;
            return <ellipse key={i} cx={86 * Math.sin(t)} cy={39 * Math.cos(t)} rx="46" ry="38"
              transform={`rotate(${i * 2.5} ${86 * Math.sin(t)} ${39 * Math.cos(t)})`}
              fill={gradient} stroke={ink} strokeOpacity=".45" strokeWidth=".65" />;
          })}
        </g>
      )}
      {art === 1 && (
        <>
          <path fill={gradient} d="M0 0H320V180H0Z" />
          <circle fill={paper} cx="206" cy="51" r="30" />
          <path fill={mint} d="M0 70L35 50 43 53 76 38 91 51 120 57 157 76 181 69 196 81 228 64 249 60 290 34 320 47V180H0Z" />
          <path fill={forest} opacity=".34" d="M0 67L55 51 111 83 124 80 166 99 190 94 222 82 267 68 300 55 320 62V180H0Z" />
          <path d={ridges[0]} fill={forest} opacity=".53" />
          <path d={ridges[1]} fill={forest} opacity=".78" />
          <path d={ridges[2]} fill={forest} />
          <path d={ridges[3]} fill={ink} opacity=".86" />
          <path d="M140 35q4 -1 6 3q0 -4 6 -5m-32 9q3 0 5 3q0 -3 4 -4m28 -16q3 0 4 2q0 -2 4 -3" stroke={ink} fill="none" />
        </>
      )}
      {art === 2 && (
        <g transform="translate(160 90) rotate(-18)">
          {Array.from({ length: 16 }, (_, i) =>
            <ellipse key={i} transform={`rotate(${22.5*i})`} cx="0" cy="-77" rx="13" ry="55" fill={i % 2 ? cream : ink} />)}
          <circle r="33" fill={red} />
        </g>
      )}
      {art === 3 && <path d={waves} fill="none" stroke={gradient} strokeWidth="1.1" />}
      {art === 4 && (
        <g transform="translate(160 90) scale(1 .75)">
          {Array.from({ length: 9 }, (_, i) =>
            <ellipse key={i} transform={`rotate(${i * 40})`} cx="0" cy="-54" rx="27" ry="61" fill={red} />)}
          <circle r="32" fill={cream} />
        </g>
      )}
      {art === 5 && Array.from({ length: 15 }, (_, i) => (
        <g key={i} transform={`translate(${i % 5 * 64} ${Math.floor(i / 5) * 64 - 6})`}>
          <rect width="64" height="64" fill={i%2 ? cream : sky} />
          <path d="M0 0a64 64 0 0 1 64 64H0Z" transform={`rotate(${(i%4)*90} 32 32)`} fill={[blue, ink, red][i%3]} />
        </g>
      ))}
    </svg>
  );
}
