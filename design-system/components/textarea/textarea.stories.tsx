import { Textarea } from "@/components/ui/textarea";

export default {
  title: "Forms/Textarea",
  component: Textarea,
  args: { placeholder: "배송 메모", "aria-label": "배송 메모", rows: 3 },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-2xs">
      <Textarea aria-label="배송 메모" aria-invalid aria-describedby="delivery-note-error" rows={3} />
      <p id="delivery-note-error" className="text-label-sm text-danger-fg">
        배송 메모를 입력한다
      </p>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
