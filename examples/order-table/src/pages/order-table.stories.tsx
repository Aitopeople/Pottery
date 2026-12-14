import { sample } from "@/lib/sample";
import { OrderTablePage } from "./order-table";

export default {
  title: "Pages/Order Table",
  component: OrderTablePage,
};

export const Default = { tags: ["reflow"] };

/** The first order's actions menu, opened the way a person opens it: `pottery verify` plays the flow. */
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: sample({ en: "Actions for ORD-1207-0001", ko: "ORD-1207-0001 작업" }) } },
    { waitFor: { role: "menuitem", name: sample({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};
