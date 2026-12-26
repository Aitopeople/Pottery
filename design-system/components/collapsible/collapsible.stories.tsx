import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Collapsible", component: Collapsible };

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Search tips", ko: "검색 팁" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { ...trigger, expanded: true } },
      { press: "Space" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  args: { defaultOpen: false },
  render: (args: import("react").ComponentProps<typeof Collapsible>) => (
    <Collapsible {...args}>
      <CollapsibleTrigger>{sample({ en: "Search tips", ko: "검색 팁" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Use quotation marks to search for an exact phrase.", ko: "큰따옴표로 감싸면 문구가 정확히 일치하는 결과만 보여요." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Open = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>{sample({ en: "Search tips", ko: "검색 팁" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Use quotation marks to search for an exact phrase.", ko: "큰따옴표로 감싸면 문구가 정확히 일치하는 결과만 보여요." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const Disabled = {
  render: () => (
    <Collapsible disabled>
      <CollapsibleTrigger>{sample({ en: "Search tips", ko: "검색 팁" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Use quotation marks to search for an exact phrase.", ko: "큰따옴표로 감싸면 문구가 정확히 일치하는 결과만 보여요." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};

export const FocusVisible = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger autoFocus>{sample({ en: "Search tips", ko: "검색 팁" })}</CollapsibleTrigger>
      <CollapsibleContent>
        <p className="pt-xs text-body-sm text-fg-subtle">{sample({ en: "Use quotation marks to search for an exact phrase.", ko: "큰따옴표로 감싸면 문구가 정확히 일치하는 결과만 보여요." })}</p>
      </CollapsibleContent>
    </Collapsible>
  ),
};
