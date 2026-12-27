import { Box } from "@/components/ui/box";
import { Stack } from "@/components/ui/stack";
import { Container } from "@/components/ui/container";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Grid, GridItem } from "@/components/ui/grid";
import { PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { ButtonGroup } from "@/components/ui/button-group";
import { CardGroup } from "@/components/ui/card";

it("uses local tracks and spans without applying viewport defaults", () => {
  const { container } = render(<Grid container columns={{ base: 2, md: 5 }}>
    <GridItem containerSpan={{ base: 1, md: 3 }} />
  </Grid>);
  expect(container.innerHTML).toContain("@min-[42rem]/ptry-grid:grid-cols-5");
  expect(container.innerHTML).toContain("@min-[42rem]/ptry-grid:col-span-3");
  expect(container.innerHTML).not.toContain("grid-cols-12");
});

it("keeps explicit section padding and lets groups opt out of their defaults", () => {
  const { container } = render(<PageShell classNames={{ content: "gap-0" }}>
    <Section spacing="none" className="py-24"><ButtonGroup joined={false}><button /></ButtonGroup></Section>
    <CardGroup gridClassName="gap-0"><div /></CardGroup>
  </PageShell>);
  expect(container.querySelector("section")?.className).toBe("py-24");
  expect(container.innerHTML).not.toMatch(/py-0!|rounded-none|gap-md/);
  expect(container.querySelector("[data-card-align]")?.className).toContain("gap-0");
});

it("separates frame placement, text, axis gaps and local responsiveness", () => {
  const { container } = render(<Container size="measure" position="end" gutter="none">
    <Stack respondTo="container" direction={{ base: "column", md: "row" }}
      justify="evenly" align={{ base: "center", lg: "baseline" }} gap="group" columnGap="inline">
      <Box width="fit" p="inset" textAlign="end" className="p-xs" />
    </Stack>
  </Container>);
  expect(container.firstElementChild!.className).toBe("ms-auto max-w-(--layout-measure) w-full");
  const stack = container.querySelector('[data-slot="stack"]')!;
  expect(stack.className).toContain("@min-[42rem]:flex-row");
  expect(stack.className).toContain("@min-[56rem]:items-baseline");
  expect(stack.className).toContain("gap-x-(--layout-inline)");
  expect(stack.className).toContain("justify-evenly");
  expect(stack.firstElementChild!.className).toBe("w-fit text-end p-xs");
});
