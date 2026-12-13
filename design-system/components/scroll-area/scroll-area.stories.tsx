import { ScrollArea } from "@/components/ui/scroll-area";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Scroll Area", component: ScrollArea };

export const Default = {
  render: () => (
    <ScrollArea className="h-[10rem] max-w-[18rem] rounded-md border border-line">
      <ul className="p-sm text-body-sm">
        {Array.from({ length: 20 }, (_, i) => (
          <li key={i} className="py-2xs">
            {sample({ en: `Chapter ${i + 1}`, ko: `제${i + 1}장` })}
          </li>
        ))}
      </ul>
    </ScrollArea>
  ),
};
