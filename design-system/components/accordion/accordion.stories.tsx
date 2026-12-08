import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default { title: "Data Display/Accordion", component: Accordion };

export const Default = {
  render: () => (
    <Accordion className="max-w-[32rem]" defaultValue={["ship"]}>
      <AccordionItem value="ship">
        <AccordionTrigger>배송은 언제 시작되나요?</AccordionTrigger>
        <AccordionContent>결제 후 영업일 기준 1일 안에 출고된다.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>취소하면 언제 환불되나요?</AccordionTrigger>
        <AccordionContent>카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple = {
  render: () => (
    <Accordion className="max-w-[32rem]" multiple defaultValue={["ship", "refund"]}>
      <AccordionItem value="ship">
        <AccordionTrigger>배송은 언제 시작되나요?</AccordionTrigger>
        <AccordionContent>결제 후 영업일 기준 1일 안에 출고된다.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>취소하면 언제 환불되나요?</AccordionTrigger>
        <AccordionContent>카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Closed = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger>배송은 언제 시작되나요?</AccordionTrigger>
        <AccordionContent>결제 후 영업일 기준 1일 안에 출고된다.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>취소하면 언제 환불되나요?</AccordionTrigger>
        <AccordionContent>카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Disabled = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger>배송은 언제 시작되나요?</AccordionTrigger>
        <AccordionContent>결제 후 영업일 기준 1일 안에 출고된다.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="exchange" disabled>
        <AccordionTrigger>교환 신청은 어디서 하나요? (준비 중)</AccordionTrigger>
        <AccordionContent>주문 상세에서 교환을 신청한다.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const FocusVisible = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger autoFocus>배송은 언제 시작되나요?</AccordionTrigger>
        <AccordionContent>결제 후 영업일 기준 1일 안에 출고된다.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
