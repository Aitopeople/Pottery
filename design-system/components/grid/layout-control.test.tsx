import { SimpleGrid } from "@/components/ui/simple-grid";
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

it("leaves CSS-owned tracks alone and limits span conflicts to one scope", () => {
  const { container } = render(<Grid container className="grid-cols-2">
    <GridItem containerSpan={12} />
    <GridItem containerSpan={6} />
    <GridItem span={4} className="col-span-1 md:col-span-2 col-span-3!" />
    <Grid container columns={4}><GridItem containerSpan={6} /></Grid>
  </Grid>);
  const root = container.querySelector('[data-slot="grid"]')!;
  expect(root.className).not.toContain("grid-cols-12");
  expect(root.hasAttribute("data-grid-tracks")).toBe(false);
  expect(root.children[0].classList.contains("col-span-full")).toBe(true);
  expect(root.children[1].className).not.toContain("col-span");
  expect(root.children[2].className).toBe("min-w-0 col-span-1 md:col-span-2 col-span-3!");
  expect(root.querySelector('[data-slot="grid"]')!.firstElementChild!.classList.contains("col-span-2")).toBe(true);
});

it("sizes the query boundary and follows mixed responsive tracks without stealing child styles", () => {
  const { container } = render(<Grid container columns={4} style={{ width: "100%", color: "red" }}
    className="max-w-[320px] grow lg:grid-cols-2 p-xs" containerClassName="mx-auto">
    <GridItem containerSpan={6} />
    <GridItem containerSpan={12} />
    <GridItem span={2} />
  </Grid>);
  const outer = container.firstElementChild as HTMLElement, grid = outer.firstElementChild as HTMLElement;
  expect(outer.className).toContain("max-w-[320px] grow mx-auto");
  expect(outer.style.width).toBe("100%");
  expect(grid.style.color).toBe("red");
  expect(grid.className).toContain("grid-cols-4");
  expect(grid.className).toContain("lg:grid-cols-2 p-xs");
  expect(grid.hasAttribute("data-grid-cascade")).toBe(true);
  expect((grid.children[0] as HTMLElement).style.getPropertyValue("--ptry-fraction")).toBe("6");
  expect(grid.children[1].className).toContain("col-span-full");
  expect(grid.children[2].className).toContain("col-span-2");
});

it("places and hides the actual frame and restores it at the requested breakpoint", () => {
  const {container} = render(<Grid container className="justify-self-end col-start-2 hidden md:grid gap-lg"/>);
  const frame = container.firstElementChild!;
  expect(frame.className).toContain("justify-self-end col-start-2 hidden md:grid");
  expect(frame.firstElementChild!.className).toContain("gap-lg");
  expect(frame.firstElementChild!.className).not.toContain("justify-self");
});

it("resolves fractions on a viewport grid as well as a container", () => {
  const {container} = render(<Grid columns={{base:4,md:6}}><GridItem containerSpan={6}/></Grid>);
  expect(container.querySelector('[data-slot=grid-item]')!.className).toContain("col-span-2 md:col-span-3");
});

it("accepts a product minimum with local track overrides", () => {
  const {container} = render(<SimpleGrid minChildWidth="var(--tile)" className="grid-cols-2" />);
  const el = container.firstElementChild as HTMLElement;
  expect(el.style.getPropertyValue("--ptry-cell-min")).toBe("var(--tile)");
  expect(el.className).not.toContain("auto-fill");
});

it("keeps custom tracks and fluid lengths with the intended owner", () => {
  const { container } = render(<Grid container columns="2fr 3fr" className="size-[240px] hidden min-[500px]:grid max-[320px]:hidden [&>div]:hidden"
    style={{ marginBlockStart: 10 }} gap="clamp(4px, 2vw, 20px)" rowGap="md">
    <Box width="min(100%, 42rem)" /><Stack gap="var(--air)" />
  </Grid>);
  const frame = container.firstElementChild as HTMLElement;
  const grid = frame.firstElementChild as HTMLElement;
  expect(frame.className).toContain("size-[240px] hidden min-[500px]:grid max-[320px]:hidden");
  expect(frame.style.marginBlockStart).toBe("10px");
  expect(grid.className).toContain("[&>div]:hidden");
  expect(grid.className).toContain("grid-cols-(--ptry-cols)");
  expect(grid.style.gridTemplateColumns).toBe("");
  expect(grid.style.getPropertyValue("--ptry-cols")).toBe("2fr 3fr");
  expect(grid.className).toContain("gap-y-md");
  expect(grid.style.getPropertyValue("--ptry-fluid-gap-x")).toBe("clamp(4px, 2vw, 20px)");
  expect(grid.innerHTML).toContain("--ptry-fluid-width");
  expect(grid.innerHTML).toContain("--ptry-fluid-gap");
});

it("mixes CSS and token axes with overrides scoped to the appropriate breakpoint", () => {
  const { container } = render(<Grid container className="h-24 md:size-56 lg:grid-cols-1"
    columns={{ base: "2fr 1fr", md: 3 }} gap={{ base: "8px 16px", md: "clamp(1px, 3vw, 40px)", lg: "sm" }} rowGap="lg">
    <Box width={{ base: "fit", lg: "40vw" }} maxWidth="72ch" p="4px 10px" py="md"/>
  </Grid>);
  const frame = container.firstElementChild as HTMLElement;
  expect(frame.className).toContain("h-24 md:size-56");
  const grid = frame.firstElementChild as HTMLElement;
  expect(grid.style.gridTemplateColumns).toBe("");
  expect(grid.className).toContain("lg:grid-cols-1");
  expect(grid.className).toContain("@min-[42rem]/ptry-grid:grid-cols-3");
  expect(grid.style.getPropertyValue("--ptry-fluid-gap-x")).toBe("16px");
  expect(grid.style.getPropertyValue("--ptry-fluid-gap-x-md")).toBe("clamp(1px, 3vw, 40px)");
  expect(grid.className).toContain("@min-[56rem]:gap-x-sm");
  expect(grid.className).toContain("gap-y-lg");
  const box = grid.firstElementChild as HTMLElement;
  expect(box.style.getPropertyValue("--ptry-fluid-px")).toBe("10px");
  expect(box.style.getPropertyValue("--ptry-fluid-width-lg")).toBe("40vw");
  expect(box.style.getPropertyValue("--ptry-fluid-limit")).toBe("72ch");
});

it("keeps the start across span changes and resolves shares within a subgrid", () => {
  const { container } = render(<Grid container columns={{ base: 4, lg: 16 }}>
    <GridItem start={1} span={{ base: 4, lg: 14 }} rowSpan={2} subgrid><GridItem containerSpan={6}/></GridItem>
  </Grid>);
  const item = container.querySelector<HTMLElement>("[data-slot=grid-item]")!;
  expect(item.style.getPropertyValue("--ptry-placement-lg")).toBe("1 / span 14");
  expect(item.style.getPropertyValue("--ptry-rows")).toBe("2");
  expect(item.firstElementChild!.className).toContain("@min-[56rem]/ptry-grid:col-span-7");
});
