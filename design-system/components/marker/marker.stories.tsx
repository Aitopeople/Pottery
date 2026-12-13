import { Marker } from "@/components/ui/marker";
import { sample } from "@/lib/sample";

export default { title: "AI/Marker", component: Marker };

export const InText = {
  render: () => (
    <p className="max-w-[28rem] text-body-sm text-fg">
      {sample({ en: "The workshop starts at 2 PM", ko: "워크숍은 오후 2시에 시작해요" })}
      <Marker index={1} href="#" title={sample({ en: "Workshop schedule", ko: "워크숍 일정" })} />
      {sample({ en: ". Take the elevator to the third floor", ko: ". 엘리베이터를 타고 3층으로 오세요" })}
      <Marker index={2} href="#" title={sample({ en: "Venue guide", ko: "장소 안내" })} />.
    </p>
  ),
};

export const FocusVisible = {
  render: () => (
    <p className="max-w-[28rem] text-body-sm text-fg">
      {sample({ en: "The workshop is in Room 301", ko: "워크숍은 301호에서 열려요" })}
      <Marker index={1} href="#" autoFocus title={sample({ en: "Venue guide", ko: "장소 안내" })} />.
    </p>
  ),
};
