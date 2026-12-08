import { Carousel, CarouselItem } from "@/components/ui/carousel";

export default { title: "Data Display/Carousel", component: Carousel };

export const Default = {
  render: () => (
    <Carousel aria-label="공지" className="max-w-[24rem]">
      {["설 연휴 배송 안내", "신규 택배사 연동", "정산 주기 변경"].map((t, i) => (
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
    <Carousel aria-label="공지" loop className="max-w-[24rem]">
      {["설 연휴 배송 안내", "신규 택배사 연동", "정산 주기 변경"].map((t, i) => (
        <CarouselItem key={t} aria-label={`${i + 1} / 3`}>
          <div className="flex h-[8rem] items-center justify-center rounded-lg bg-surface-muted text-body-md font-semibold">{t}</div>
        </CarouselItem>
      ))}
    </Carousel>
  ),
};
