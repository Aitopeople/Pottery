import { type AlertProps, Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Alert",
  component: Alert,
  argTypes: { tone: { options: ["info", "success", "warning", "danger"] } },
};

export const Tones = {
  render: () => (
    <div className="flex max-w-[32rem] flex-col gap-sm">
      <Alert tone="info">
        <AlertTitle>{sample({ en: "Scheduled maintenance", ko: "서비스 점검 안내" })}</AlertTitle>
        <AlertDescription>{sample({ en: "Search may be slow from 10 to 11 PM today.", ko: "오늘 밤 10시부터 11시까지 검색이 느려질 수 있어요." })}</AlertDescription>
      </Alert>
      <Alert tone="danger">
        <AlertTitle>{sample({ en: "Couldn't save changes", ko: "저장 실패" })}</AlertTitle>
        <AlertDescription>{sample({ en: "Check your connection and try again.", ko: "인터넷 연결을 확인하고 다시 시도해 주세요." })}</AlertDescription>
      </Alert>
    </div>
  ),
};

export const Success = {
  args: { tone: "success" },
  render: ({ tone }: Pick<AlertProps, "tone">) => (
    <Alert tone={tone} className="max-w-[32rem]">
      <AlertTitle>{sample({ en: "Upload complete", ko: "업로드 완료" })}</AlertTitle>
      <AlertDescription>{sample({ en: "Three files were added to the shared folder.", ko: "공유 폴더에 파일 3개를 추가했어요." })}</AlertDescription>
    </Alert>
  ),
};

export const Warning = {
  args: { tone: "warning" },
  render: ({ tone }: Pick<AlertProps, "tone">) => (
    <Alert tone={tone} className="max-w-[32rem]">
      <AlertTitle>{sample({ en: "Storage almost full", ko: "저장 공간 부족" })}</AlertTitle>
      <AlertDescription>{sample({ en: "You have 100 MB left. Delete unused files to free up space.", ko: "100MB 남았어요. 쓰지 않는 파일을 삭제해 주세요." })}</AlertDescription>
    </Alert>
  ),
};
