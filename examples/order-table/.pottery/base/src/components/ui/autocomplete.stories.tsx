import { Autocomplete } from "@/components/ui/autocomplete";

export default {
  title: "Forms/Autocomplete",
  component: Autocomplete,
  args: { items: ["서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시"], placeholder: "도시", "aria-label": "도시", className: "max-w-[20rem]" },
};

export const Default = {};
