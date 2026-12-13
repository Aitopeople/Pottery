import { Stepper } from "@/components/ui/stepper";
import { sample } from "@/lib/sample";

export default {
  title: "Navigation/Stepper",
  component: Stepper,
  args: {
    steps: sample({ en: ["Choose file", "Map columns", "Preview", "Import"], ko: ["파일 선택", "열 연결", "미리보기", "가져오기"] }),
    current: 2,
  },
};

export const Default = {};
export const First = { args: { current: 0 } };
export const AllComplete = { args: { current: 4 } };
