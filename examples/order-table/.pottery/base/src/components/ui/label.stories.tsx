import { Label } from "@/components/ui/label";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Label",
  component: Label,
  args: { children: sample({ en: "Display name", ko: "표시 이름" }) },
};

export const Default = {};
