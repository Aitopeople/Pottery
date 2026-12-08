import { Container } from "@/components/ui/container";

export default {
  title: "Layout/Container",
  component: Container,
};

export const Page = {
  render: () => (
    <Container>
      <div className="rounded-md border border-dashed border-line-strong p-md text-body-sm text-fg-subtle">container.2xl (1376px), 좌우 spacing.md → lg 이상 spacing.lg</div>
    </Container>
  ),
};

export const Form = {
  render: () => (
    <Container size="md">
      <div className="rounded-md border border-dashed border-line-strong p-md text-body-sm text-fg-subtle">container.md (768px): 폼과 설명 글</div>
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
