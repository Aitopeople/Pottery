import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export interface SaveBarProps {
  /** True while saving: the button says so and stays focused, and does not submit twice. */
  saving: boolean;
}

/**
 * The page's one primary button, at the left under the last section. It is never disabled because the form
 * is incomplete: pressing it shows what is missing. While saving it stays focusable, so focus is not lost.
 */
export function SaveBar({ saving }: SaveBarProps) {
  return (
    <div>
      <Button type="submit" disabled={saving} focusableWhenDisabled>
        {saving ? sample({ en: "Saving…", ko: "저장하는 중…" }) : sample({ en: "Save changes", ko: "변경 사항 저장" })}
      </Button>
    </div>
  );
}
