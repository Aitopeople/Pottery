import { Marker } from "@/components/ui/marker";
import { sample } from "@/lib/sample";

export default { title: "AI/Marker", component: Marker };

export const InText = {
  render: () => (
    <p className="max-w-[28rem] text-body-sm text-fg">
      {sample({ en: "All delayed orders came from the same fulfillment center", ko: "지연 주문은 모두 같은 물류센터에서 나왔다" })}
      <Marker index={1} href="#" title={sample({ en: "Fulfillment center outbound log", ko: "물류센터 출고 기록" })} />
      {sample({ en: ". This center ships today's afternoon arrivals the next day", ko: ". 이 센터는 오늘 오후 입고분을 다음 날 출고한다" })}
      <Marker index={2} href="#" title={sample({ en: "Fulfillment center notice", ko: "물류센터 공지" })} />.
    </p>
  ),
};
