import * as React from "react";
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

/** Focuses the marker on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => ref.current?.querySelector("a")?.focus(), []);
  return (
    <p ref={ref} className="max-w-[28rem] text-body-sm text-fg">
      {children}
    </p>
  );
}

export const FocusVisible = {
  render: () => (
    <FocusFirst>
      {sample({ en: "Four orders ship tomorrow morning", ko: "주문 4건이 내일 오전에 출고된다" })}
      <Marker index={1} href="#" title={sample({ en: "Fulfillment center notice", ko: "물류센터 공지" })} />.
    </FocusFirst>
  ),
};
