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

export const FluidEdges = {
  tags: ["reflow", "narrow"],
  render: () => <div className="@container">
    <Container size="none" respondTo="container" gutter="clamp(1rem, 6cqi, 5rem)" className="bg-surface-muted">
      <div className="bg-surface py-md text-center text-body-sm">
        {sample({ en: "The outer padding follows this panel.", ko: "바깥 여백이 이 영역의 너비에 맞춰 변합니다." })}
      </div>
    </Container>
  </div>,
};

export const ReadingWidth = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Container size={{ base: "compact", md: "measure" }} position="end" gutter="none">
      <p className="border-s-2 border-line-strong ps-md text-body-md">
        {sample({ en: "A vessel starts with a small ball of clay. The potter centers it on the wheel before drawing up the walls.", ko: "그릇 한 점은 작은 흙덩이에서 출발합니다. 물레 위에 흙을 올려 중심을 잡고 천천히 옆면을 끌어 올립니다." })}
      </p>
    </Container>
  ),
};

export const LocalFrame = {
  render: () => (
    <div className="@container">
      <Container respondTo="container" width="fit" position={{ base: "center", md: "end" }}
        gutter={{ base: "xs", md: "inset" }} className="bg-surface-muted py-sm">
        {sample({ en: "Last edited today", ko: "오늘 마지막으로 편집함" })}
      </Container>
    </div>
  ),
};
