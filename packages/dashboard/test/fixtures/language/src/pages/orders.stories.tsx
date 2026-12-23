import { sample } from "../lib/sample";
import { OrdersPage } from "./orders";

export default { title: "Pages/Orders", component: OrdersPage };

export const Default = {
  args: { customer: sample({ en: "Hanbit Trading", ko: "한빛상사" }) },
  // The flow finds the button by the words under check, so lang:page does not play it.
  flow: () => [{ click: { role: "button", name: sample({ en: "Save changes", ko: "변경 사항 저장" }) } }],
};
