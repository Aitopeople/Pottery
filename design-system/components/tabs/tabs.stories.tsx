import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

export default { title: "Navigation/Tabs", component: Tabs };

export const Default = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">주문 정보</TabsTab>
        <TabsTab value="ship">배송</TabsTab>
        <TabsTab value="log">처리 기록</TabsTab>
      </TabsList>
      <TabsPanel value="info">결제 금액 121,800원 · 카드 결제</TabsPanel>
      <TabsPanel value="ship">CJ대한통운 · 송장번호 미입력</TabsPanel>
      <TabsPanel value="log">12.07 10:51 주문 접수</TabsPanel>
    </Tabs>
  ),
};

export const Disabled = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">주문 정보</TabsTab>
        <TabsTab value="ship">배송</TabsTab>
        <TabsTab value="return" disabled>
          반품
        </TabsTab>
      </TabsList>
      <TabsPanel value="info">결제 금액 121,800원 · 카드 결제</TabsPanel>
      <TabsPanel value="ship">CJ대한통운 · 송장번호 미입력</TabsPanel>
      <TabsPanel value="return">반품 요청 없음</TabsPanel>
    </Tabs>
  ),
};

export const FocusVisible = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info" autoFocus>
          주문 정보
        </TabsTab>
        <TabsTab value="ship">배송</TabsTab>
      </TabsList>
      <TabsPanel value="info">결제 금액 121,800원 · 카드 결제</TabsPanel>
      <TabsPanel value="ship">CJ대한통운 · 송장번호 미입력</TabsPanel>
    </Tabs>
  ),
};
