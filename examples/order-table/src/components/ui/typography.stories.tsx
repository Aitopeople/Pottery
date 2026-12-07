import { Code, Heading, Text } from "@/components/ui/typography";

export default {
  title: "Foundation/Typography",
  component: Text,
  args: { children: "오늘 들어온 주문 23건 중 4건이 지연됐다." },
  argTypes: { size: { options: ["lg", "md", "sm", "label"] }, tone: { options: ["default", "subtle", "danger", "success"] } },
};

export const Body = {};
export const Scale = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Heading size="display">23건</Heading>
      <Heading size="lg">주문 운영</Heading>
      <Heading size="md">오늘 주문</Heading>
      <Heading size="sm">배송 지연</Heading>
      <Text>본문은 한국어에 맞춘 줄 간격 1.6을 쓴다.</Text>
      <Text size="sm" tone="subtle">
        보조 설명 <Code>ORD-1207-0004</Code>
      </Text>
    </div>
  ),
};
