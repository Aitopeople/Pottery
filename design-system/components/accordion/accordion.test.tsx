import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

function Faq({ multiple = false }: { multiple?: boolean }) {
  return (
    <Accordion multiple={multiple}>
      <AccordionItem value="ship">
        <AccordionTrigger>Shipping</AccordionTrigger>
        <AccordionContent>Ships in one business day.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refund">
        <AccordionTrigger>Refunds</AccordionTrigger>
        <AccordionContent>Refunds take 3–5 business days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="exchange" disabled>
        <AccordionTrigger>Exchanges</AccordionTrigger>
        <AccordionContent>Not available yet.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

describe("Accordion keyboard", () => {
  it("moves between triggers with Tab and toggles with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Faq />);
    const shipping = screen.getByRole("button", { name: "Shipping" });
    const refunds = screen.getByRole("button", { name: "Refunds" });

    await user.tab();
    expect(document.activeElement).toBe(shipping);
    expect(shipping.getAttribute("aria-expanded")).toBe("false");

    await user.keyboard("{Enter}");
    expect(shipping.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("region", { name: "Shipping" })).toBeTruthy();
    expect(document.activeElement).toBe(shipping);

    await user.keyboard(" ");
    expect(shipping.getAttribute("aria-expanded")).toBe("false");

    await user.tab();
    expect(document.activeElement).toBe(refunds);
  });

  it("closes the open item when another opens, unless multiple is set", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Faq />);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Shipping" }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("button", { name: "Refunds" }).getAttribute("aria-expanded")).toBe("true");
    unmount();

    render(<Faq multiple />);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Shipping" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Refunds" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("skips a disabled item", async () => {
    const user = userEvent.setup();
    render(<Faq />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(document.body);
    expect(screen.getByRole("button", { name: "Exchanges" }).getAttribute("aria-expanded")).toBe("false");
  });


  it("wraps the trigger in an h3 by default and in the heading level asked for", () => {
    const { rerender } = render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger>Refunds</AccordionTrigger>
          <AccordionContent>3–5 business days</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Refunds" })).toBeTruthy();
    rerender(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger headingLevel={4}>Refunds</AccordionTrigger>
          <AccordionContent>3–5 business days</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByRole("heading", { level: 4, name: "Refunds" })).toBeTruthy();
  });
});

it("lets the page own the indicator and both panel layers", async () => {
  const view = (indicator: React.ReactNode) => <Accordion><AccordionItem value="section">
    <AccordionTrigger indicator={indicator}>Expand</AccordionTrigger>
    <AccordionContent classNames={{ panel: "shell", inner: "body" }}>Details</AccordionContent>
  </AccordionItem></Accordion>;
  const { container, rerender } = render(view(null));
  expect(container.querySelector("svg")).toBeNull();
  rerender(view(<span aria-hidden>+</span>));
  await userEvent.click(screen.getByText("+"));
  expect(screen.getByText("Details").matches(".shell > .body")).toBe(true);
});
