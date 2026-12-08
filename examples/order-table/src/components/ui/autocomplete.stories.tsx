import { Autocomplete } from "@/components/ui/autocomplete";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Autocomplete",
  component: Autocomplete,
  args: {
    items: sample({
      en: ["Seoul", "Busan", "Daegu", "Incheon", "Gwangju", "Daejeon", "Ulsan"],
      ko: ["서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시"],
    }),
    placeholder: sample({ en: "City", ko: "도시" }),
    "aria-label": sample({ en: "City", ko: "도시" }),
    emptyText: sample({ en: "No suggestions", ko: "후보가 없다" }),
    className: "max-w-[20rem]",
  },
};

export const Default = {};
