import { createElement as h } from "react";

// Not a screen: lang:page skips it.
export default { title: "Badge" };

export const Default = { render: () => h("main", { style: { padding: 48 } }, h("p", null, "New")) };
