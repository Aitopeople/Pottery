import { Code, Heading, Text } from "@/components/ui/typography";
import { sample } from "@/lib/sample";

export default {
  title: "Foundation/Typography",
  component: Text,
  args: { children: sample({ en: "4 of today's 23 orders are delayed.", ko: "오늘 들어온 주문 23건 중 4건이 지연됐다." }) },
  argTypes: { size: { options: ["lg", "md", "sm", "label"] }, tone: { options: ["default", "subtle", "danger", "success"] } },
};

export const Body = {};
export const Scale = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Heading size="display">{sample({ en: "23 orders", ko: "23건" })}</Heading>
      <Heading size="lg">{sample({ en: "Order operations", ko: "주문 운영" })}</Heading>
      <Heading size="md">{sample({ en: "Today's orders", ko: "오늘 주문" })}</Heading>
      <Heading size="sm">{sample({ en: "Delayed shipments", ko: "배송 지연" })}</Heading>
      <Text>{sample({ en: "Body text uses a 1.6 line height tuned for Korean.", ko: "본문은 한국어에 맞춘 줄 간격 1.6을 쓴다." })}</Text>
      <Text size="sm" tone="subtle">
        {sample({ en: "Supporting text", ko: "보조 설명" })} <Code>ORD-1207-0004</Code>
      </Text>
    </div>
  ),
};

// Korean demonstration: shown in Korean in every language.
// Korean wraps between words (eojeol), not mid-word: the global CSS that `pottery init` writes sets
// `word-break: keep-all` on body, so Text needs no extra class.
export const KoreanLineBreaking = {
  render: () => (
    <div className="max-w-[16rem]">
      <Text>배송이 지연된 주문은 물류센터 출고 기록을 확인한 뒤 고객에게 예상 도착일과 함께 안내 문자를 보낸다. 한국어는 어절 단위로 줄을 바꿔야 단어가 중간에서 끊기지 않는다.</Text>
    </div>
  ),
};
