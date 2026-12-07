import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default { title: "Data Display/Card", component: Card };

export const Default = {
  render: () => (
    <Card className="max-w-[22rem]">
      <CardHeader>
        <CardTitle>오늘 주문</CardTitle>
        <CardDescription>12월 7일 09시 기준</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-display-md font-semibold">23건</p>
      </CardContent>
      <CardFooter>
        <Button variant="secondary" size="sm">
          주문 보기
        </Button>
      </CardFooter>
    </Card>
  ),
};
