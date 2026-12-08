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
        en: ["Lunar New Year shipping schedule", "New carrier integration", "Settlement cycle change"],
        ko: ["설 연휴 배송 안내", "신규 택배사 연동", "정산 주기 변경"],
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
        en: ["Lunar New Year shipping schedule", "New carrier integration", "Settlement cycle change"],
        ko: ["설 연휴 배송 안내", "신규 택배사 연동", "정산 주기 변경"],
      }).map((t, i) => (
        <CarouselItem key={t} aria-label={`${i + 1} / 3`}>
          <div className="flex h-[8rem] items-center justify-center rounded-lg bg-surface-muted text-body-md font-semibold">{t}</div>
        </CarouselItem>
      ))}
    </Carousel>
  ),
};
