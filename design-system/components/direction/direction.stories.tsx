import { Direction } from "@/components/ui/direction";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Direction", component: Direction };

export const RightToLeft = {
  args: { dir: "rtl" },
  argTypes: { dir: { options: ["rtl", "ltr"] } },
  render: (args: import("react").ComponentProps<typeof Direction>) => (
    <Direction {...args}>
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTab value="a">الملفات</TabsTab>
          <TabsTab value="b">المجلدات</TabsTab>
        </TabsList>
      </Tabs>
    </Direction>
  ),
};

export const LeftToRight = {
  render: () => (
    <Direction dir="ltr">
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTab value="a">{sample({ en: "Files", ko: "파일" })}</TabsTab>
          <TabsTab value="b">{sample({ en: "Folders", ko: "폴더" })}</TabsTab>
        </TabsList>
      </Tabs>
    </Direction>
  ),
};
