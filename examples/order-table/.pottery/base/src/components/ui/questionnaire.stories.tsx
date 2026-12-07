import { Questionnaire } from "@/components/ui/questionnaire";

export default {
  title: "AI/Questionnaire",
  component: Questionnaire,
  args: { question: "지연 주문 4건을 어떻게 처리할까?", options: ["고객에게 지연 안내", "다른 센터로 재배정", "그대로 두기"], className: "max-w-[30rem]" },
};

export const Default = {};
