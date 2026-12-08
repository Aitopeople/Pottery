import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Accordion", component: Accordion };

export const Default = {
  render: () => (
    <Accordion className="max-w-[32rem]" defaultValue={["ship"]}>
      <AccordionItem value="ship">
        <AccordionTrigger>{sample({ en: "When does shipping start?", ko: "배송은 언제 시작되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Orders ship within 1 business day of payment.", ko: "결제 후 영업일 기준 1일 안에 출고된다." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>{sample({ en: "When am I refunded after canceling?", ko: "취소하면 언제 환불되나요?" })}</AccordionTrigger>
        <AccordionContent>
          {sample({ en: "Card payments are refunded in 3–5 business days, bank transfers within 1 business day.", ko: "카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다." })}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple = {
  render: () => (
    <Accordion className="max-w-[32rem]" multiple defaultValue={["ship", "refund"]}>
      <AccordionItem value="ship">
        <AccordionTrigger>{sample({ en: "When does shipping start?", ko: "배송은 언제 시작되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Orders ship within 1 business day of payment.", ko: "결제 후 영업일 기준 1일 안에 출고된다." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>{sample({ en: "When am I refunded after canceling?", ko: "취소하면 언제 환불되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Card payments are refunded in 3–5 business days, bank transfers within 1 business day.", ko: "카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Closed = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger>{sample({ en: "When does shipping start?", ko: "배송은 언제 시작되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Orders ship within 1 business day of payment.", ko: "결제 후 영업일 기준 1일 안에 출고된다." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>{sample({ en: "When am I refunded after canceling?", ko: "취소하면 언제 환불되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Card payments are refunded in 3–5 business days, bank transfers within 1 business day.", ko: "카드 결제는 3~5영업일, 계좌이체는 1영업일 안에 환불된다." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Disabled = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger>{sample({ en: "When does shipping start?", ko: "배송은 언제 시작되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Orders ship within 1 business day of payment.", ko: "결제 후 영업일 기준 1일 안에 출고된다." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="exchange" disabled>
        <AccordionTrigger>{sample({ en: "Where do I request an exchange? (Coming soon)", ko: "교환 신청은 어디서 하나요? (준비 중)" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Request an exchange from the order details page.", ko: "주문 상세에서 교환을 신청한다." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const FocusVisible = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="ship">
        <AccordionTrigger autoFocus>{sample({ en: "When does shipping start?", ko: "배송은 언제 시작되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Orders ship within 1 business day of payment.", ko: "결제 후 영업일 기준 1일 안에 출고된다." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
