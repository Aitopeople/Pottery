import * as React from "react";
import { sample } from "@/lib/sample";
import { EdgeGlint } from "./edge-glint";

export default { title: "Recipes/Edge glint", tags: ["immersive"] };

function Feature() {
  return (
    <div className="flex w-full flex-col gap-lg">
      <a href="#collection" className="relative flex w-full max-w-(--container-md) flex-col gap-xs rounded-xl bg-surface-subtle p-xl text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <EdgeGlint />
        <span className="text-body-sm text-fg-subtle">{sample({ en: "Studio collection", ko: "공방 기획전" })}</span>
        <span className="text-heading-lg font-semibold text-balance break-keep">{sample({ en: "Explore the winter glaze", ko: "겨울 유약 컬렉션 둘러보기" })}</span>
      </a>
      <p className="text-body-md text-fg-subtle" id="collection">
        {sample({ en: "Use Tab or hover over the link.", ko: "Tab으로 링크에 초점을 옮기거나 포인터를 올려 보세요." })}
      </p>
    </div>
  );
}

export const Default = { render: () => <Feature /> };
export const ReducedMotion = {
  render: () => <div data-motion="reduce"><Feature /></div>,
};

function Choice() {
  const [active, setActive] = React.useState(false);
  return (
    <button type="button" aria-pressed={active} onClick={() => setActive(!active)}
      className="relative flex flex-wrap items-center gap-md rounded-xl bg-surface-subtle px-xl py-lg text-body-md font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <EdgeGlint active={active} />
      {sample({ en: "Winter collection", ko: "겨울 컬렉션" })}
      <span aria-hidden="true" className="text-primary">{active ? sample({ en: "Selected", ko: "선택함" }) : sample({ en: "Select", ko: "선택" })}</span>
    </button>
  );
}

export const Controlled = { render: () => <Choice /> };
