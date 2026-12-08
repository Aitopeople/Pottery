import { DatePicker } from "@/components/ui/date-picker";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Date Picker",
  component: DatePicker,
  args: { placeholder: sample({ en: "Ship date", ko: "출고일" }), "aria-label": sample({ en: "Ship date", ko: "출고일" }), className: "max-w-[14rem]" },
};

export const Default = {};
export const WithValue = { args: { value: new Date(2026, 11, 9) } };
