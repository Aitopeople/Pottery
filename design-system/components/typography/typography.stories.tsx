import { Code, Heading, Text } from "@/components/ui/typography";
import { sample } from "@/lib/sample";

export default {
  title: "Foundation/Typography",
  component: Text,
  args: { children: sample({ en: "The quick brown fox jumps over the lazy dog.", ko: "다람쥐 헌 쳇바퀴에 타고파." }) },
  argTypes: { size: { options: ["lg", "md", "sm", "label"] }, tone: { options: ["default", "subtle", "danger", "success"] } },
};

export const Body = {};
export const LandingScale = {
  render: () => (
    <div className="flex flex-col gap-section">
      <Heading level={1} size="display-xl">{sample({ en: "Every contract in one place", ko: "계약부터 정산까지 한곳에서" })}</Heading>
      <Heading size="display-lg">{sample({ en: "Approvals without the wait", ko: "승인 대기 시간을 줄입니다" })}</Heading>
    </div>
  ),
};
export const Scale = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Heading size="display">{sample({ en: "Display", ko: "큰 제목" })}</Heading>
      <Heading size="lg">{sample({ en: "Page title", ko: "페이지 제목" })}</Heading>
      <Heading size="md">{sample({ en: "Section title", ko: "섹션 제목" })}</Heading>
      <Heading size="sm">{sample({ en: "Subheading", ko: "소제목" })}</Heading>
      <Text>{sample({ en: "Body text uses a 1.6 line height tuned for Korean.", ko: "본문은 한국어에 맞춘 줄 간격 1.6을 쓴다." })}</Text>
      <Text size="sm" tone="subtle">
        {sample({ en: "Supporting text", ko: "보조 설명" })} <Code>font-size</Code>
      </Text>
    </div>
  ),
};
export const TextSizes = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text size="lg">{sample({ en: "Large body: introductory text", ko: "큰 본문: 도입 문단" })}</Text>
      <Text size="md">{sample({ en: "Default body: paragraphs and lists", ko: "기본 본문: 문단과 목록" })}</Text>
      <Text size="sm">{sample({ en: "Small body: tables and supporting text", ko: "작은 본문: 표와 보조 설명" })}</Text>
      <Text size="label">{sample({ en: "Label: field names and badges", ko: "레이블: 필드 이름과 배지" })}</Text>
    </div>
  ),
};
export const Tones = {
  render: () => (
    <div className="flex flex-col gap-xs">
      <Text tone="default">{sample({ en: "Default text", ko: "기본 텍스트" })}</Text>
      <Text tone="subtle">{sample({ en: "Subtle: as of Dec 7, 09:00", ko: "보조: 12월 7일 09시 기준" })}</Text>
      <Text tone="danger">{sample({ en: "Could not save changes", ko: "변경 사항을 저장하지 못했어요" })}</Text>
      <Text tone="success">{sample({ en: "Changes saved", ko: "변경 사항을 저장했어요" })}</Text>
    </div>
  ),
};

// Korean demonstration: shown in Korean in every language.
// Korean wraps between words (eojeol), not mid-word: the global CSS that `pottery init` writes sets
// `word-break: keep-all` on body, so Text needs no extra class.
export const KoreanLineBreaking = {
  render: () => (
    <div className="max-w-[16rem]">
      <Text>화면 너비에 따라 문장이 여러 줄로 이어집니다. 한국어는 어절 단위로 줄을 바꾸면 단어가 중간에서 끊기지 않아 긴 글도 편하게 읽을 수 있습니다.</Text>
    </div>
  ),
};

export const Roles = {
  tags: ["density-aware"],
  render: () => (
    <div className="flex flex-col gap-sm wrap-anywhere">
      <h1 className="text-page-title font-semibold">{sample({ en: "December activity", ko: "12월 활동" })}</h1>
      <h2 className="text-section-title font-semibold">{sample({ en: "Public archive", ko: "공개 자료실" })}</h2>
      <dl>
        <dt className="text-field-label">{sample({ en: "Unique views", ko: "순 조회 수" })}</dt>
        <dd className="text-numeric tabular-nums">{sample({ en: "12,840,000", ko: "12,840,000회" })}</dd>
      </dl>
      <p className="text-caption text-fg-subtle">{sample({ en: "Through December 9, excluding repeat visits.", ko: "12월 9일까지 중복 방문을 제외한 수치입니다." })}</p>
    </div>
  ),
};

export const Verse = {
  render: () => (
    <article className="space-y-sm">
      <Heading level={5} unstyled className="font-mono text-[15px]">{sample({ en: "V. Tide", ko: "다섯. 밀물" })}</Heading>
      <Heading level={6} size="sm">{sample({ en: "Before dawn", ko: "동트기 전" })}</Heading>
      <Text unstyled className="text-body-lg">
        {sample({ en: "The shore writes", ko: "물가가 쓴다" })}<br />
        <span className="text-body-sm italic">{sample({ en: "a line in salt.", ko: "소금 한 줄을." })}</span>
      </Text>
    </article>
  ),
};

import { Link } from "@/components/ui/typography-link";
export const InlineLink = { render: () => <p id="notes">{sample({en:"More details in ",ko:"자세한 내용은 "})}
  <Link href="#notes">{sample({en:"the notes",ko:"참고 자료"})}</Link>{sample({en:".",ko:"에서 확인하세요."})}</p> };
