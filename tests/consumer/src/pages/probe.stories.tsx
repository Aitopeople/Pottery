import { Probe, label } from "./probe";

export default { title: "Pages/Probe", component: Probe };
export const Default = { tags: ["reflow"] };
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: label("Actions", "작업") } },
    { waitFor: { role: "menuitem", name: label("View", "보기") } },
  ],
};
