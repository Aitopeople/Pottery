import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export default {
  title: "Actions/Button",
  component: Button,
  args: { size: "md", variant: "primary", disabled: false, loading: false, children: sample({ en: "Save", ko: "저장" }) },
  argTypes: {
    variant: { options: ["primary", "secondary", "ghost", "danger"] },
    size: { options: ["sm", "md", "lg"] },
  },
};

export const Primary = { tags: ["density-aware"], args: { variant: "primary" } };
export const Secondary = { args: { variant: "secondary" } };
export const Ghost = { args: { variant: "ghost" } };
export const Danger = { args: { variant: "danger", children: sample({ en: "Delete", ko: "삭제" }) } };
export const Disabled = { args: { disabled: true } };
export const Sizes = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button size="sm">{sample({ en: "Small", ko: "작게" })}</Button>
      <Button size="md">{sample({ en: "Default", ko: "기본" })}</Button>
      <Button size="lg">{sample({ en: "Large", ko: "크게" })}</Button>
    </div>
  ),
};
export const IconOnly = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button iconOnly size="sm" variant="ghost" aria-label={sample({ en: "Close", ko: "닫기" })}>
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m3 3 10 10M13 3 3 13" />
        </svg>
      </Button>
      <Button iconOnly variant="secondary" aria-label={sample({ en: "Search", ko: "검색" })}>
        <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7.5" cy="7.5" r="5.5" />
          <path d="m12 12 4 4" />
        </svg>
      </Button>
      <Button iconOnly size="lg" aria-label={sample({ en: "Add", ko: "추가" })}>
        <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10 3v14M3 10h14" />
        </svg>
      </Button>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
export const Loading = { args: { loading: true, children: sample({ en: "Saving…", ko: "저장 중…" }) } };

export const StateMatrix = {
  tags: ["density-aware"],
  render: () => (
    <div className="flex flex-col gap-md">
      {(["primary", "secondary", "ghost", "danger"] as const).map(variant => (
        <div key={variant} className="flex flex-wrap items-center gap-sm">
          <Button variant={variant}>{sample({ en: "Save", ko: "저장" })}</Button>
          <Button variant={variant} loading>{sample({ en: "Saving…", ko: "저장 중…" })}</Button>
          <Button variant={variant} disabled>{sample({ en: "Unavailable", ko: "사용 불가" })}</Button>
        </div>
      ))}
      <Button variant="ghost" aria-pressed>{sample({ en: "Pinned", ko: "고정됨" })}</Button>
    </div>
  ),
};
