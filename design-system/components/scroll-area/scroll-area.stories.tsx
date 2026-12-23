import { ScrollArea } from "@/components/ui/scroll-area";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Scroll Area", component: ScrollArea };

const name = () => sample({ en: "Chapters", ko: "목차" });

function Chapters({ limit = false }: { limit?: boolean }) {
  return (
    <ScrollArea aria-label={limit ? name() : undefined} className={limit ? "max-h-[10rem] max-w-[18rem] rounded-md border border-line" : "h-[10rem] max-w-[18rem] rounded-md border border-line"}>
      <ul className="p-sm text-body-sm">
        {Array.from({ length: 20 }, (_, i) => (
          <li key={i} className="py-2xs">
            {sample({ en: `Chapter ${i + 1}`, ko: `제${i + 1}장` })}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}

export const Default = { render: () => <Chapters /> };
export const Wide = {
  render: () => (
    <ScrollArea aria-label={name()} className="h-[10rem] max-w-[18rem] rounded-md border border-line">
      <ul className="w-[30rem] p-sm text-body-sm">
        {Array.from({ length: 20 }, (_, i) => (
          <li key={i} className="py-2xs">{sample({ en: `Chapter ${i + 1}: a title kept on one line`, ko: `제${i + 1}장 한 줄로 보여 주는 제목` })}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
};
export const MaxHeight = {
  tags: ["narrow", "short"],
  render: () => <Chapters limit />,
  keyboardFlow: () => {
    const viewport = { role: "region", name: name() };
    return [
      { press: "Tab" }, { expectFocus: { ...viewport, scrollEdge: "top" } },
      { press: "End" }, { expectFocus: { ...viewport, scrollEdge: "bottom" } },
      { press: "Home" }, { expectFocus: { ...viewport, scrollEdge: "top" } },
    ];
  },
};
