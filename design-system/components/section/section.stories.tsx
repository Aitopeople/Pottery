import { Section } from "@/components/ui/section";
import { sample } from "@/lib/sample";

export default { title: "Layout/Section", component: Section };

export const Default = {
  render: () => (
    <div className="divide-y divide-line">
      <Section spacing="auto">
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Summary", ko: "요약" })}</h2>
      </Section>
      <Section spacing="auto">
        <h2 className="text-heading-sm font-semibold">{sample({ en: "Recent activity", ko: "최근 활동" })}</h2>
      </Section>
    </div>
  ),
};

export const LocalRhythm = {
  tags: ["reflow"],
  render: () => (
    <Section gap={{ base: "md", md: "lg" }} aria-labelledby="program-title">
      <h2 id="program-title" className="text-heading-sm font-semibold">{sample({ en: "Today's program", ko: "오늘의 상영작" })}</h2>
      {["14:00", "18:30"].map((time, i) => (
        <Section key={time} gap="2xs">
          <h3 className="font-medium">{i ? sample({ en: "Blue hour", ko: "푸른 시간" }) : sample({ en: "Across the river", ko: "강 건너" })}</h3>
          <p className="text-body-sm text-fg-subtle"><time>{time}</time> · {i ? sample({ en: "Theater 2", ko: "2관" }) : sample({ en: "Theater 1", ko: "1관" })}</p>
        </Section>
      ))}
    </Section>
  ),
};

export const SiteRegions = {
  tags: ["reflow"],
  render: () => (
    <div className="text-body-sm text-fg">
      <Section as="header" columnGap="lg" rowGap="xs" className="flex-row flex-wrap items-center border-b border-line py-sm">
        <strong className="text-heading-sm">{sample({ en: "Frame", ko: "프레임" })}</strong>
        <nav className="flex flex-wrap gap-x-md gap-y-xs">
          <a className="py-xs" href="#program">{sample({ en: "Screenings", ko: "상영 일정" })}</a>
          <a className="py-xs" href="#visit">{sample({ en: "Visit", ko: "오시는 길" })}</a>
        </nav>
        <a className="ms-auto py-xs" href="#contact">{sample({ en: "Contact", ko: "문의" })}</a>
      </Section>
      <div id="program" className="py-lg"><LocalRhythm.render /></div>
      <Section as="footer" rowGap="md" columnGap="lg" className="grid sm:grid-cols-2 border-t border-line py-md">
        <div id="visit"><strong>{sample({ en: "Visit", ko: "오시는 길" })}</strong><p className="mt-xs">{sample({ en: "River Center, Level 2", ko: "강변문화센터 2층" })}</p></div>
        <div id="contact"><strong>{sample({ en: "Contact", ko: "문의" })}</strong><p className="mt-xs"><a className="underline" href="mailto:hello@example.com">hello@example.com</a></p></div>
      </Section>
    </div>
  ),
};

export const ParentSpacing = {
  tags: ["reflow"],
  render: () => (
    <div className="grid gap-lg md:grid-cols-2">
      <Section><h2>{sample({ en: "In progress", ko: "진행 중" })}</h2></Section>
      <Section className="text-end"><h2>{sample({ en: "Completed", ko: "완료" })}</h2></Section>
    </div>
  ),
};

import { HeadingScope, useHeadingLevel } from "@/components/ui/section-outline";

function Part({text}:{text:string}) {
  const level = useHeadingLevel();
  const Tag = ("h"+level) as "h2";
  return <Tag className="text-body-md">{text}</Tag>;
}
export const DocumentOutline = {render:()=> <HeadingScope>
  <Part text={sample({en:"Field notes",ko:"현장 기록"})}/>
  <HeadingScope><Part text={sample({en:"Observations",ko:"관찰 내용"})}/></HeadingScope>
</HeadingScope>};
