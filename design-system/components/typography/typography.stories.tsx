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
export const TextSizes = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text size="lg">큰 본문: 주문 요약 첫 문단</Text>
      <Text size="md">기본 본문: 오늘 들어온 주문 23건</Text>
      <Text size="sm">작은 본문: 표와 보조 설명</Text>
      <Text size="label">레이블: 필드 이름과 배지</Text>
    </div>
  ),
};
export const Tones = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text tone="default">기본: 주문 23건</Text>
      <Text tone="subtle">보조: 12월 7일 09시 기준</Text>
      <Text tone="danger">위험: 결제 실패 2건</Text>
      <Text tone="success">성공: 발송 완료 19건</Text>
    </div>
  ),
};
