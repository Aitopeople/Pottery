import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Section } from "@/components/ui/section";

it("separates outer spacing, local gaps and region semantics", () => {
  const { container } = render(<>
    <Section as="header" />
    <Section spacing="auto" gap="none" columnGap="3vw" className="grid"><Section spacing="auto" /></Section>
    <Section as="footer" gap={{ base: "sm", lg: "lg" }} respondTo="container" />
  </>);
  const [header, body, footer] = Array.from(container.children) as HTMLElement[];
  expect(header.hasAttribute("data-space-sections")).toBe(false);
  expect(header.classList.contains("flex")).toBe(false);
  expect(body.style.getPropertyValue("--ptry-fluid-gap-x")).toBe("3vw");
  expect(body.classList.contains("grid")).toBe(true);
  expect(body.hasAttribute("data-space-sections")).toBe(true);
  expect(body.className).toContain("layout-section-gap");
  expect(footer.tagName).toBe("FOOTER");
  expect(footer.className).toContain("gap-lg");
});
