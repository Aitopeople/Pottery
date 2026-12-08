import { Direction } from "@/components/ui/direction";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";

export default { title: "Foundation/Direction", component: Direction };

export const RightToLeft = {
  render: () => (
    <Direction dir="rtl">
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTab value="a">الطلبات</TabsTab>
          <TabsTab value="b">الشحن</TabsTab>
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
          <TabsTab value="a">주문</TabsTab>
          <TabsTab value="b">배송</TabsTab>
        </TabsList>
      </Tabs>
    </Direction>
  ),
};
