import { Container } from "@/components/ui/container";
import { sample } from "@/lib/sample";

export default {
  title: "Layout/Container",
  component: Container,
};

export const Page = {
  args: { size: "2xl" },
  argTypes: { size: { options: ["md", "lg", "xl", "2xl", "none"] } },
  render: ({ size }: React.ComponentProps<typeof Container>) => (
    <Container size={size}>
      <div className="rounded-md border border-dashed border-line-strong p-md text-body-sm text-fg-subtle">
        {size === "none" ? sample({ en: "Full width", ko: "전체 너비" }) : `container.${size}`}
      </div>
    </Container>
  ),
};

export const Form = {
  render: () => (
    <Container size="md">
      <div className="rounded-md border border-dashed border-line-strong p-md text-body-sm text-fg-subtle">
        {sample({ en: "container.md (768px): forms and prose", ko: "container.md (768px): 폼과 설명 글" })}
      </div>
    </Container>
  ),
};

export const Sizes = {
  render: () => (
    <div className="flex flex-col gap-sm">
      {(["lg", "xl", "none"] as const).map((size) => (
        <Container key={size} size={size}>
          <div className="rounded-md border border-dashed border-line-strong p-md text-body-sm text-fg-subtle">size = {size}</div>
        </Container>
      ))}
    </div>
  ),
};
