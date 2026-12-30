import { Pencil, RefreshCw, Sparkles, WandSparkles } from "lucide-react";

/** Pass to AILabel's icons prop. Override individual stages with a spread. */
export function aiLabelIcons(size = 12) {
  return {
    generated: <Sparkles size={size} />,
    generating: <RefreshCw size={size} />,
    edited: <Pencil size={size} />,
    assisted: <WandSparkles size={size} />,
  };
}
