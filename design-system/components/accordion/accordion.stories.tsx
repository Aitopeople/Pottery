import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Accordion", component: Accordion };

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: true } },
      { press: "Space" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { ...trigger, expanded: true } },
    ];
  },
  args: { multiple: false, disabled: false },
  render: (args: import("react").ComponentProps<typeof Accordion>) => (
    <Accordion {...args} className="max-w-[32rem]" defaultValue={["autosave"]}>
      <AccordionItem value="autosave">
        <AccordionTrigger>{sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Your changes are saved as you type.", ko: "입력하는 동안 자동으로 저장돼요." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="history">
        <AccordionTrigger>{sample({ en: "How do I restore an earlier version?", ko: "이전 버전으로 돌아갈 수 있나요?" })}</AccordionTrigger>
        <AccordionContent>
          {sample({ en: "Open version history, choose a version, and select Restore.", ko: "버전 기록에서 원하는 버전을 고르고 복원을 눌러 주세요." })}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple = {
  render: () => (
    <Accordion className="max-w-[32rem]" multiple defaultValue={["autosave", "history"]}>
      <AccordionItem value="autosave">
        <AccordionTrigger>{sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Your changes are saved as you type.", ko: "입력하는 동안 자동으로 저장돼요." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="history">
        <AccordionTrigger>{sample({ en: "How do I restore an earlier version?", ko: "이전 버전으로 돌아갈 수 있나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Open version history, choose a version, and select Restore.", ko: "버전 기록에서 원하는 버전을 고르고 복원을 눌러 주세요." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Closed = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="autosave">
        <AccordionTrigger>{sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Your changes are saved as you type.", ko: "입력하는 동안 자동으로 저장돼요." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="history">
        <AccordionTrigger>{sample({ en: "How do I restore an earlier version?", ko: "이전 버전으로 돌아갈 수 있나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Open version history, choose a version, and select Restore.", ko: "버전 기록에서 원하는 버전을 고르고 복원을 눌러 주세요." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Disabled = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="autosave">
        <AccordionTrigger>{sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Your changes are saved as you type.", ko: "입력하는 동안 자동으로 저장돼요." })}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="offline" disabled>
        <AccordionTrigger>{sample({ en: "Can I edit offline? (Coming soon)", ko: "오프라인에서도 편집할 수 있나요? (준비 중)" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Offline editing is coming soon.", ko: "오프라인 편집을 준비하고 있어요." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const FocusVisible = {
  render: () => (
    <Accordion className="max-w-[32rem]">
      <AccordionItem value="autosave">
        <AccordionTrigger autoFocus>{sample({ en: "When are my changes saved?", ko: "변경 사항은 언제 저장되나요?" })}</AccordionTrigger>
        <AccordionContent>{sample({ en: "Your changes are saved as you type.", ko: "입력하는 동안 자동으로 저장돼요." })}</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
