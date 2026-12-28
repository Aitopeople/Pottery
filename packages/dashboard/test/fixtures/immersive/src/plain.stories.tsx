// Not tagged: verify runs only the regular matrix on it, with no filmstrip.
import { createElement as h } from "react";

export default { title: "Fixture/Plain" };

export const Default = { render: () => h("main", { style: { padding: 48 } }, h("h1", null, "Plain")) };

// At a 1280px starting width only the 175% step crosses this breakpoint.
export const Intermediate = { render: () => h("main", null,
  h("style", null, "@media (min-width:700px) and (max-width:750px) {article {width:150vw}}"),
  h("article", null, "Intermediate overflow")) };
export const RootOnly = { render: () => h("main", null,
  h("style", null, 'html[style*="200%"] article {width:150vw}'),
  h("article", null, "Root override overflow")) };
