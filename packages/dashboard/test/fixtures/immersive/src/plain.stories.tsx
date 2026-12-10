// Not tagged: verify runs only the regular matrix on it, with no filmstrip.
import { createElement as h } from "react";

export default { title: "Fixture/Plain" };

export const Default = { render: () => h("main", { style: { padding: 48 } }, h("h1", null, "Plain")) };
