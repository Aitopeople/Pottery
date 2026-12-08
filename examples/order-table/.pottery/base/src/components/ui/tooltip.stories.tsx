import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Tooltip",
  component: Tooltip,
};

export const Default = {
  render: () => (
    <Tooltip content={sample({ en: "Print shipping label", ko: "송장 출력" })}>
      <Button variant="ghost" size="sm" aria-label={sample({ en: "Print shipping label", ko: "송장 출력" })}>
        🖨
      </Button>
    </Tooltip>
  ),
};
