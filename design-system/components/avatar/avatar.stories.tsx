import { Avatar } from "@/components/ui/avatar";
import { sample } from "@/lib/sample";

export default {
  title: "Data Display/Avatar",
  component: Avatar,
  args: { name: sample({ en: "Olivia Park", ko: "김하늘" }) },
  argTypes: { size: { options: ["sm", "md", "lg"] } },
};

export const Initials = {};

// A local, undecodable image keeps the failed load deterministic without any network request.
export const FailedImage = {
  tags: ["narrow", "reflow"],
  args: { name: sample({ en: "👩🏾‍💻 Engineering", ko: "김하늘" }), src: "data:image/png;base64,AA==" },
};
// Korean demonstration, kept in every language: Hangul names show two initials, Latin names one.
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-sm">
      <Avatar name="김하늘" size="sm" />
      <Avatar name="이도윤" size="md" />
      <Avatar name="Park" size="lg" />
    </div>
  ),
};
const portrait =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#9fb8e6"/><circle cx="32" cy="26" r="12" fill="#f1f2f4"/><rect x="14" y="42" width="36" height="24" rx="12" fill="#f1f2f4"/></svg>',
  );
export const WithImage = { args: { name: sample({ en: "Olivia Park", ko: "김하늘" }), src: portrait } };

/** Next to the visible name, the avatar is hidden from screen readers so the name isn't read twice. */
export const Decorative = {
  render: () => (
    <div className="flex items-center gap-xs text-body-sm text-fg">
      <Avatar name={sample({ en: "Olivia Park", ko: "김하늘" })} size="sm" decorative />
      {sample({ en: "Olivia Park", ko: "김하늘" })}
    </div>
  ),
};
