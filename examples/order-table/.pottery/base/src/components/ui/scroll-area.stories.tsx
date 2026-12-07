import { ScrollArea } from "@/components/ui/scroll-area";

export default { title: "Foundation/Scroll Area", component: ScrollArea };

export const Default = {
  render: () => (
    <ScrollArea className="h-[10rem] max-w-[18rem] rounded-md border border-line">
      <ul className="p-sm text-body-sm">
        {Array.from({ length: 20 }, (_, i) => (
          <li key={i} className="py-2xs">
            ORD-1207-{String(i + 1).padStart(4, "0")}
          </li>
        ))}
      </ul>
    </ScrollArea>
  ),
};
