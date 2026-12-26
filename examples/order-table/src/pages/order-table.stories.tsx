import { useState } from "react";
import { Button } from "@/components/ui/button";
import { orderText } from "./orders";
import { OrderTablePage } from "./order-table";

export default {
  title: "Pages/Order Table",
  component: OrderTablePage,
};

export const Default = { tags: ["reflow"] };

/** The first order's actions menu, opened the way a person opens it: `pottery verify` plays the flow. */
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: orderText({ en: "Actions for ORD-1207-0001", ko: "ORD-1207-0001 작업" }) } },
    { waitFor: { role: "menuitem", name: orderText({ en: "Cancel order", ko: "주문 취소" }) } },
  ],
};

const loadReceipt = orderText({ en: "View receipt", ko: "영수증 보기" });
const receiptTitle = orderText({ en: "Receipt number", ko: "영수증 번호" });

function ReceiptLookup() {
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<string>();
  const [failed, setFailed] = useState(false);
  async function load() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(new URL("./order-receipt.json", import.meta.url));
      if (!response.ok) throw new Error("Receipt unavailable");
      const data = await response.json();
      if (data.order !== "ORD-1207-0001" || !data.document) throw new Error("Unexpected receipt");
      setReceipt(data.document);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-sm wrap-anywhere">
      <p>ORD-1207-0001</p>
      <Button disabled={busy} focusableWhenDisabled aria-busy={busy} onClick={load}>
        {busy ? orderText({ en: "Loading receipt…", ko: "영수증 불러오는 중…" }) : loadReceipt}
      </Button>
      {failed && <p role="alert">{orderText({ en: "Could not load the receipt. Try again.", ko: "영수증을 불러오지 못했어요. 다시 시도해 주세요." })}</p>}
      <div role="status">{receipt && !busy && !failed && <><h2>{receiptTitle}</h2><p>{receipt}</p></>}</div>
    </div>
  );
}

export const Receipt = {
  tags: ["data-loading"],
  render: () => <ReceiptLookup />,
  flow: () => [
    { click: { role: "button", name: loadReceipt } },
    { waitFor: { role: "heading", name: receiptTitle } },
  ],
};
