import * as React from "react";
import { Attachment, type AttachmentProps } from "@/components/ui/attachment";

export default {
  title: "AI/Attachment",
  component: Attachment,
  args: { name: "주문내역_1207.xlsx", size: "48 KB" },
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
