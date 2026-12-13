import { Carousel, CarouselItem } from "@/components/ui/carousel";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Carousel", component: Carousel };

export const Default = {
  render: () => (
    <Carousel
      aria-label={sample({ en: "Announcements", ko: "공지" })}
      labels={sample({ en: undefined, ko: { previous: "이전", next: "다음" } })}
      className="max-w-[24rem]"
    >
      {sample({
        en: ["New keyboard shortcuts", "Dark mode is here", "Try the new editor"],
        ko: ["새 단축키 안내", "다크 모드 출시", "새 편집기 미리 보기"],
      }).map((t, i) => (
        <CarouselItem key={t}>
          <div className="flex h-[8rem] items-center justify-center rounded-lg bg-surface-muted text-body-md font-semibold">
            {i + 1}. {t}
          </div>
        </CarouselItem>
      ))}
    </Carousel>
  ),
};

export const Loop = {
  render: () => (
    <Carousel
      aria-label={sample({ en: "Announcements", ko: "공지" })}
      labels={sample({ en: undefined, ko: { previous: "이전", next: "다음" } })}
      loop
      className="max-w-[24rem]"
    >
      {sample({
        en: ["New keyboard shortcuts", "Dark mode is here", "Try the new editor"],
        ko: ["새 단축키 안내", "다크 모드 출시", "새 편집기 미리 보기"],
      }).map((t, i) => (
        <CarouselItem key={t} aria-label={`${i + 1} / 3`}>
          <div className="flex h-[8rem] items-center justify-center rounded-lg bg-surface-muted text-body-md font-semibold">{t}</div>
        </CarouselItem>
      ))}
    </Carousel>
  ),
};
