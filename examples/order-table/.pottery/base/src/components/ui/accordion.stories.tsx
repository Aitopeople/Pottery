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
