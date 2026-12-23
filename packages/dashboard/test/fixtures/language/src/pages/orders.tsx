import { createElement as h } from "react";
import { sample } from "../lib/sample";

/** The defect: the button and the field are Korean only in the preview. Its heading follows the page. */
export function OrdersPage({ customer = "NAVER" }: { customer?: string }) {
  const korean = document.documentElement.lang === "ko";
  return h("main", { style: { padding: 48 } },
    h("h1", null, korean ? "주문" : "Orders"),
    h("p", null, customer),
    h("p", null, korean ? "Slack 연결됨" : "Slack connected"),
    h("input", { placeholder: sample({ en: "Order number", ko: "주문 번호" }), "aria-label": korean ? "검색" : "Search" }),
    h("button", null, sample({ en: "Save changes", ko: "변경 사항 저장" })),
  );
}
