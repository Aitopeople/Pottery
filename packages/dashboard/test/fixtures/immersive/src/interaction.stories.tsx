import { createElement as h, useState } from "react";

export default { title: "Fixture/Interaction" };

function Request() {
  const [label, setLabel] = useState("Load");
  return h("button", { onClick: async () => {
    const start = performance.now();
    setLabel("Loading");
    const response = await fetch(location.href, { cache: "no-store" });
    setLabel(!response.ok ? "Failed" : performance.now() - start >= 750 ? "Delayed" : "Immediate");
  } }, label);
}

export const Network = {
  tags: ["data-loading"],
  render: () => h(Request),
  flow: [{ click: { role: "button", name: "Load" } }, { waitFor: { role: "button", name: "Delayed" } }],
};

function Measure() {
  const [height, setHeight] = useState(0);
  return h("button", {
    style: { height: "var(--spacing-control-md, 36px)" },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => setHeight(e.currentTarget.offsetHeight),
  }, height ? String(height) : "Measure");
}

export const Compact = {
  tags: ["density-aware"],
  render: () => h(Measure),
  flow: [{ click: { role: "button", name: "Measure" } }, { waitFor: { role: "button", name: "32" } }],
};

export const Regular = {
  render: () => h(Measure),
  keyboardFlow: [{ press: "Tab" }, { press: "Enter" }, { expectFocus: { role: "button", name: "36", text: "36" } }],
};
