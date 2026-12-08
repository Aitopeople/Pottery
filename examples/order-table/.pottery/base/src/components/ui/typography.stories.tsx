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
export const TextSizes = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text size="lg">{sample({ en: "Large body: the first paragraph of an order summary", ko: "큰 본문: 주문 요약 첫 문단" })}</Text>
      <Text size="md">{sample({ en: "Default body: 23 orders came in today", ko: "기본 본문: 오늘 들어온 주문 23건" })}</Text>
      <Text size="sm">{sample({ en: "Small body: tables and supporting text", ko: "작은 본문: 표와 보조 설명" })}</Text>
      <Text size="label">{sample({ en: "Label: field names and badges", ko: "레이블: 필드 이름과 배지" })}</Text>
    </div>
  ),
};
export const Tones = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text tone="default">{sample({ en: "Default: 23 orders", ko: "기본: 주문 23건" })}</Text>
      <Text tone="subtle">{sample({ en: "Subtle: as of Dec 7, 09:00", ko: "보조: 12월 7일 09시 기준" })}</Text>
      <Text tone="danger">{sample({ en: "Danger: 2 payments failed", ko: "위험: 결제 실패 2건" })}</Text>
      <Text tone="success">{sample({ en: "Success: 19 shipped", ko: "성공: 발송 완료 19건" })}</Text>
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
