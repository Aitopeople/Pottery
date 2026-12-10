import { sample } from "@/lib/sample";
import { TiltCard, TiltCardMedia } from "./tilt-card";

export default {
  title: "Recipes/Tilt card",
  tags: ["immersive"],
};

const tiles = () =>
  sample({
    en: [
      { title: "Tokens", caption: "One source for colour, type and motion." },
      { title: "Stories", caption: "Every state drawn in a real browser." },
      { title: "Drift", caption: "Mistakes caught in the editor." },
    ],
    ko: [
      { title: "토큰", caption: "색, 글꼴, 모션의 원본이 하나다." },
      { title: "스토리", caption: "모든 상태를 실제 브라우저에서 그린다." },
      { title: "Drift", caption: "편집기에서 실수를 잡는다." },
    ],
  });

/**
 * Showcase tiles: a decorative picture and a caption. The picture turns a few degrees toward a mouse or pen
 * anywhere over the card; the card's frame and the caption stay flat.
 */
const Showcase = (props: { motion?: "reduce" }) => (
  <div data-motion={props.motion} className="grid w-full max-w-(--container-lg) gap-lg md:grid-cols-3">
    {tiles().map((t) => (
      <TiltCard key={t.title} className="flex flex-col gap-md">
        <TiltCardMedia>
          <svg viewBox="0 0 160 96" aria-hidden="true" className="w-full bg-primary-subtle text-primary">
            <circle cx="44" cy="48" r="24" fill="currentColor" opacity="0.9" />
            <rect x="80" y="28" width="56" height="12" rx="6" fill="currentColor" opacity="0.6" />
            <rect x="80" y="52" width="40" height="12" rx="6" fill="currentColor" opacity="0.35" />
          </svg>
        </TiltCardMedia>
        <div className="flex flex-col gap-2xs">
          <h3 className="text-heading-sm font-semibold text-fg">{t.title}</h3>
          <p className="text-body-md text-fg-subtle">{t.caption}</p>
        </div>
      </TiltCard>
    ))}
  </div>
);

export const Default = { render: () => <Showcase /> };

/** Under `data-motion="reduce"` the pictures stay flat: no listeners, and `--motion-tilt` is 0. */
export const ReducedMotion = { render: () => <Showcase motion="reduce" /> };
