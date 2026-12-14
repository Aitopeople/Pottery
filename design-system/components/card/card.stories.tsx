import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, type CardProps } from "@/components/ui/card";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Card", component: Card };

export const Default = {
  render: ({ variant }: CardProps) => (
    <Card variant={variant} className="max-w-[22rem]">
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

export const Flat = { ...Default, tags: ["reflow"], args: { variant: "flat" as const } };
export const Filled = { ...Default, tags: ["reflow"], args: { variant: "filled" as const } };
export const Outlined = { ...Default, tags: ["reflow"], args: { variant: "outlined" as const } };
export const Elevated = {
  tags: ["reflow"],
  render: () => (
    <Card variant="elevated" className="max-w-(--container-sm)">
      <CardHeader>
        <CardDescription>{sample({ en: "Moving to In progress", ko: "진행 중 단계로 이동 중" })}</CardDescription>
        <CardTitle>{sample({ en: "Prepare clay for the morning session", ko: "오전 체험용 점토 소분하기" })}</CardTitle>
      </CardHeader>
      <CardContent>ST-31</CardContent>
    </Card>
  ),
};
