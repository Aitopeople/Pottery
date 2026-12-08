import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default { title: "Data Display/Collapsible", component: Collapsible };

export const Default = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger>고급 필터</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Open = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>고급 필터</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Disabled = {
  render: () => (
    <Collapsible disabled>
      <CollapsibleTrigger>고급 필터</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const FocusVisible = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger autoFocus>고급 필터</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">결제 수단, 배송 지역, 쿠폰 사용 여부로 좁힌다.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};
