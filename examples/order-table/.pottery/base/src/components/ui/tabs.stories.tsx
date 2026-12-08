import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Tabs", component: Tabs };

export const Default = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">{sample({ en: "Order info", ko: "주문 정보" })}</TabsTab>
        <TabsTab value="ship">{sample({ en: "Shipping", ko: "배송" })}</TabsTab>
        <TabsTab value="log">{sample({ en: "Activity", ko: "처리 기록" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Total ₩121,800 · Card payment", ko: "결제 금액 121,800원 · 카드 결제" })}</TabsPanel>
      <TabsPanel value="ship">{sample({ en: "CJ Logistics · No tracking number yet", ko: "CJ대한통운 · 송장번호 미입력" })}</TabsPanel>
      <TabsPanel value="log">{sample({ en: "12/07 10:51 Order received", ko: "12.07 10:51 주문 접수" })}</TabsPanel>
    </Tabs>
  ),
};

export const Disabled = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">{sample({ en: "Order info", ko: "주문 정보" })}</TabsTab>
        <TabsTab value="ship">{sample({ en: "Shipping", ko: "배송" })}</TabsTab>
        <TabsTab value="return" disabled>
          {sample({ en: "Returns", ko: "반품" })}
        </TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Total ₩121,800 · Card payment", ko: "결제 금액 121,800원 · 카드 결제" })}</TabsPanel>
      <TabsPanel value="ship">{sample({ en: "CJ Logistics · No tracking number yet", ko: "CJ대한통운 · 송장번호 미입력" })}</TabsPanel>
      <TabsPanel value="return">{sample({ en: "No return requests", ko: "반품 요청 없음" })}</TabsPanel>
    </Tabs>
  ),
};

export const FocusVisible = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info" autoFocus>
          {sample({ en: "Order info", ko: "주문 정보" })}
        </TabsTab>
        <TabsTab value="ship">{sample({ en: "Shipping", ko: "배송" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Total ₩121,800 · Card payment", ko: "결제 금액 121,800원 · 카드 결제" })}</TabsPanel>
      <TabsPanel value="ship">{sample({ en: "CJ Logistics · No tracking number yet", ko: "CJ대한통운 · 송장번호 미입력" })}</TabsPanel>
    </Tabs>
  ),
};

/** The list sits left of the panels; `↑` and `↓` move between tabs. */
export const Vertical = {
  render: () => (
    <Tabs defaultValue="info" orientation="vertical" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">{sample({ en: "Order info", ko: "주문 정보" })}</TabsTab>
        <TabsTab value="ship">{sample({ en: "Shipping", ko: "배송" })}</TabsTab>
        <TabsTab value="log">{sample({ en: "Activity", ko: "처리 기록" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Total ₩121,800 · Card payment", ko: "결제 금액 121,800원 · 카드 결제" })}</TabsPanel>
      <TabsPanel value="ship">{sample({ en: "CJ Logistics · No tracking number yet", ko: "CJ대한통운 · 송장번호 미입력" })}</TabsPanel>
      <TabsPanel value="log">{sample({ en: "12/07 10:51 Order received", ko: "12.07 10:51 주문 접수" })}</TabsPanel>
    </Tabs>
  ),
};
