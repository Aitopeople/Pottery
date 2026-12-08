import * as React from "react";
import { Attachment, type AttachmentProps } from "@/components/ui/attachment";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Attachment",
  component: Attachment,
  args: {
    name: sample({ en: "orders_1207.xlsx", ko: "주문내역_1207.xlsx" }),
    size: "48 KB",
    labels: sample({ en: undefined, ko: { uploading: (progress: number) => `올리는 중 ${progress}%`, remove: (name: string) => `${name} 제거` } }),
  },
};

export const Default = {};
export const Uploading = { args: { progress: 42 } };

export const Removable = { args: { onRemove: () => {} } };

/** Focuses the remove button on mount, as keyboard focus would. Attachment does not forward `autoFocus`. */
function FocusRemove(props: AttachmentProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector("button")?.focus(), []);
  return (
    <div ref={ref}>
      <Attachment {...props} />
    </div>
  );
}

export const FocusVisible = { render: (args: AttachmentProps) => <FocusRemove {...args} onRemove={() => {}} /> };
