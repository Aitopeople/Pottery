import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Tooltip",
  component: Tooltip,
};

export const Default = {
  render: () => (
    <Tooltip content={sample({ en: "Print", ko: "인쇄" })}>
      <Button iconOnly variant="ghost" size="sm" aria-label={sample({ en: "Print", ko: "인쇄" })}>
        🖨
      </Button>
    </Tooltip>
  ),
};

export const FocusVisible = {
  render: () => (
    <Tooltip content={sample({ en: "Refresh", ko: "새로고침" })}>
      <Button iconOnly variant="ghost" size="sm" aria-label={sample({ en: "Refresh", ko: "새로고침" })} autoFocus>
        ↻
      </Button>
    </Tooltip>
  ),
};
