import { Center } from "@/components/ui/center";
import { sample } from "@/lib/sample";

export default { title: "Layout/Center", component: Center };

export const Default = {
  render: () => <Center className="h-[8rem] rounded-md border border-dashed border-line-strong text-body-sm text-fg-subtle">{sample({ en: "Centered", ko: "가운데" })}</Center>,
};
