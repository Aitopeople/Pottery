import { Separator } from "@/components/ui/separator";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Separator", component: Separator };

export const Both = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-sm text-body-sm">
      <span>{sample({ en: "Account settings", ko: "계정 설정" })}</span>
      <Separator />
      <div className="flex h-[1.25rem] items-center gap-sm">
        <span>{sample({ en: "Profile", ko: "프로필" })}</span>
        <Separator orientation="vertical" />
        <span>{sample({ en: "Security", ko: "보안" })}</span>
      </div>
    </div>
  ),
};
