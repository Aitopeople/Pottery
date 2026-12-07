import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

export default {
  title: "Overlay/Tooltip",
  component: Tooltip,
};

export const Default = {
  render: () => (
    <Tooltip content="송장 출력">
      <Button variant="ghost" size="sm" aria-label="송장 출력">
        🖨
      </Button>
    </Tooltip>
  ),
};
