import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Card", component: Card };

export const Default = {
  render: () => (
    <Card className="max-w-[22rem]">
      <CardHeader>
        <CardTitle>{sample({ en: "Today's visitors", ko: "오늘 방문자 수" })}</CardTitle>
        <CardDescription>{sample({ en: "As of Dec 7, 9:00 AM", ko: "12월 7일 09시 기준" })}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-display-md font-semibold">{sample({ en: "23", ko: "23명" })}</p>
      </CardContent>
      <CardFooter>
        <Button variant="secondary" size="sm">
          {sample({ en: "View analytics", ko: "통계 보기" })}
        </Button>
      </CardFooter>
    </Card>
  ),
};
