import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Collapsible", component: Collapsible };

export const Default = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger>{sample({ en: "Advanced filters", ko: "고급 필터" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Narrow by payment method, shipping region, and coupon use.", ko: "결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Open = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>{sample({ en: "Advanced filters", ko: "고급 필터" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Narrow by payment method, shipping region, and coupon use.", ko: "결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Disabled = {
  render: () => (
    <Collapsible disabled>
      <CollapsibleTrigger>{sample({ en: "Advanced filters", ko: "고급 필터" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Narrow by payment method, shipping region, and coupon use.", ko: "결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const FocusVisible = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger autoFocus>{sample({ en: "Advanced filters", ko: "고급 필터" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Narrow by payment method, shipping region, and coupon use.", ko: "결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};
