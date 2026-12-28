import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardGroup, Card, CardTitle, CardHeader, CardFooter, CardContent } from "@/components/ui/card";

describe("Card semantics", () => {
  it("renders the title as h3 by default and at the level asked for", () => {
    const { rerender } = render(
      <Card>
        <CardTitle>Orders today</CardTitle>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Orders today" })).toBeTruthy();
    rerender(
      <Card>
        <CardTitle headingLevel={2}>Orders today</CardTitle>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Orders today" })).toBeTruthy();
  });
});

it("lets callers style the frame and direct slots independently", () => {
  const {container} = render(<Card classNames={{root:"p-0 bg-amber-400",header:"px-0",content:"text-lg"}}>
    <CardHeader>Header</CardHeader><CardContent className="text-xl">Copy</CardContent></Card>);
  const card = container.firstElementChild!;
  expect(card.classList.contains("p-lg")).toBe(false);
  expect(card.classList.contains("bg-surface-raised")).toBe(false);
  expect(screen.getByText("Header").classList.contains("px-0")).toBe(true);
  expect(screen.getByText("Copy").className).not.toMatch(/text-lg|text-body-sm/);
  expect(screen.getByText("Copy").classList.contains("text-xl")).toBe(true);
});

it("styles header descendants and preserves a nested card's own defaults", () => {
  const { container } = render(<Card unstyled classNames={{ title: "font-bold", footer: "flex-wrap justify-end" }}>
    <CardHeader><CardTitle className="font-[650]">Local</CardTitle></CardHeader>
    <CardFooter className="flex-nowrap justify-center" />
    <Card><CardTitle>Inner</CardTitle></Card>
  </Card>);
  expect(screen.getByText("Local").className).toBe("font-[650]");
  expect(screen.getByText("Inner").className).toContain("font-semibold");
  expect(container.querySelector('[data-slot="card-footer"]')?.className).toBe("flex-nowrap justify-center");
});

it("preserves focus and uncontrolled state when switching visual modes through a wrapper", () => {
  function Heading() { return <CardTitle>Draft</CardTitle>; }
  const children = <><CardHeader><Heading /></CardHeader><CardContent><input /></CardContent></>;
  const { rerender } = render(<Card>{children}</Card>);
  const field = screen.getByRole("textbox") as HTMLInputElement;
  field.value = "keep";
  field.focus();
  for (const props of [{ classNames: { title: "text-xl" } }, { unstyled: true }, {}]) {
    rerender(<Card {...props}>{children}</Card>);
    expect(screen.getByRole("textbox")).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("keep");
    if ("classNames" in props) expect(screen.getByRole("heading").className).toContain("text-xl");
    if (props.unstyled) expect(screen.getByRole("heading").className).toBe("");
  }
});

it("respects local text, action, grid and subgrid spacing choices", () => {
  const { container } = render(<CardGroup align="compare" gridClassName="gap-0 grid-cols-1">
    <Card textAlign="end" actions="center" classNames={{ root: "gap-xs", header: "gap-lg" }}>
      <CardHeader>Details</CardHeader><CardFooter>Next</CardFooter>
    </Card>
    <Card unstyled><CardFooter>Plain</CardFooter></Card>
  </CardGroup>);
  const group = container.querySelector<HTMLElement>("[data-card-align]")!;
  expect(group.classList.contains("gap-0")).toBe(true);
  expect(group.className).not.toContain("cards:grid-cols-2");
  expect(group.children[0].classList.contains("text-end")).toBe(true);
  expect(group.children[0].classList.contains("gap-xs")).toBe(true);
  expect(screen.getByText("Details").classList.contains("gap-lg")).toBe(true);
  expect(screen.getByText("Next").className).toContain("justify-center");
  expect(screen.getByText("Plain").className).toBe("");
  expect(group.children[1].hasAttribute("data-unstyled")).toBe(true);
});

it("preserves custom regions and paired gap utilities while ordinary peers share tracks", () => {
  const view = (child: React.ReactNode) => <CardGroup align="compare">{child}</CardGroup>;
  const { container, rerender } = render(view(<Card><header>Native</header><div>Free</div></Card>));
  const mode = () => container.querySelector("[data-card-align]")?.getAttribute("data-card-align");
  expect(mode()).toBe("independent");
  rerender(view(<Card className="gap-[21px_8px]"><CardHeader>A</CardHeader><CardContent>B</CardContent></Card>));
  expect(mode()).toBe("independent");
  rerender(view(<Card><CardHeader>A</CardHeader><CardContent>B</CardContent></Card>));
  expect(mode()).toBe("compare");
});

it("compares project Card roots in narrow explicit grids and releases non-card wrappers", () => {
  function Project({wrap}: { wrap?: boolean }) {
    const part = <Card><CardHeader>Title</CardHeader><CardContent>Body</CardContent></Card>;
    return wrap ? <article>{part}</article> : part;
  }
  const view = (wrap: boolean) => <CardGroup align="compare" gridClassName="grid-cols-2">
    <Project wrap={wrap}/><Project/>
  </CardGroup>;
  const { container, rerender } = render(view(false));
  const grid = container.querySelector("[data-card-align]")!;
  expect(grid.getAttribute("data-card-align")).toBe("compare");
  expect(grid.hasAttribute("data-card-custom")).toBe(true);
  rerender(view(true));
  return waitFor(() => expect(grid.getAttribute("data-card-align")).toBe("independent"));
});

it("respects arbitrary tracks and keeps a flow card out of shared rows", () => {
  const { container, rerender } = render(<CardGroup align="compare" gridClassName="[grid-template-columns:1fr_2fr]">
    <Card><CardContent>A</CardContent></Card><Card><CardContent>B</CardContent></Card>
  </CardGroup>);
  const group = container.querySelector("[data-card-align]")!;
  expect(group.classList.contains("grid-cols-1")).toBe(false);
  expect(group.hasAttribute("data-card-custom")).toBe(true);
  rerender(<CardGroup align="compare"><Card layout="flow" variant="outlined"><CardHeader>C</CardHeader></Card></CardGroup>);
  expect(group.getAttribute("data-card-align")).toBe("independent");
  const card = screen.getByText("C").parentElement!;
  expect(card.className).toContain("border");
  expect(card.className).not.toContain("flex");
  expect(screen.getByText("C").className).toBe("");
});

it("uses the rendered column count of local CSS on resize", () => {
  const { container } = render(<><style>{".bento { grid-template-columns: 220px 220px }"}</style>
    <CardGroup align="compare" gridClassName="bento">
      <Card><CardContent>A</CardContent></Card><Card><CardContent>B</CardContent></Card>
    </CardGroup></>);
  const group = container.querySelector<HTMLElement>("[data-card-align]")!;
  expect(group.hasAttribute("data-card-custom")).toBe(true);
  group.style.gridTemplateColumns = "440px";
  window.dispatchEvent(new Event("resize"));
  return waitFor(() => expect(group.getAttribute("data-card-align")).toBe("independent"));
});

it("keeps flow typography independent of slot layout and makes explicit action alignment effective", () => {
  render(<Card layout="flow" actions="center"><CardTitle>Heading</CardTitle>
    <CardFooter>Action</CardFooter><CardContent unstyled>Plain</CardContent></Card>);
  expect(screen.getByText("Heading").className).toContain("wrap-anywhere");
  expect(screen.getByText("Action").className).toContain("flex flex-wrap justify-center");
  expect(screen.getByText("Plain").className).toBe("");
});

it("remeasures comparison tracks after a parent class changes without a resize", async () => {
  const { container, rerender } = render(<><style>{".pair .tiles { grid-template-columns: 110px 110px } .one .tiles { grid-template-columns: 220px }"}</style>
    <CardGroup className="pair" align="compare" gridClassName="tiles"><Card/><Card/></CardGroup></>);
  const group = container.querySelector("[data-card-align]")!;
  expect(group.getAttribute("data-card-align")).toBe("compare");
  rerender(<><style>{".pair .tiles { grid-template-columns: 110px 110px } .one .tiles { grid-template-columns: 220px }"}</style>
    <CardGroup className="one" align="compare" gridClassName="tiles"><Card/><Card/></CardGroup></>);
  await waitFor(() => expect(group.getAttribute("data-card-align")).toBe("independent"));
});
