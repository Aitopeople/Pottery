import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

afterEach(cleanup);

const schemeOf = (el: HTMLElement) => el.closest("[data-color-scheme]")?.getAttribute("data-color-scheme");
const motionOf = (el: HTMLElement) => el.closest("[data-motion]")?.getAttribute("data-motion");

const popups = {
  Dialog: <Dialog defaultOpen><DialogContent><DialogTitle>안내</DialogTitle><span>내용</span></DialogContent></Dialog>,
  Sheet: <Sheet defaultOpen><SheetContent><SheetTitle>안내</SheetTitle><span>내용</span></SheetContent></Sheet>,
  Popover: <Popover defaultOpen><PopoverTrigger>열기</PopoverTrigger><PopoverContent aria-label="안내"><span>내용</span></PopoverContent></Popover>,
  DropdownMenu: <DropdownMenu defaultOpen><DropdownMenuTrigger>열기</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>내용</DropdownMenuItem></DropdownMenuContent></DropdownMenu>,
  Select: <Select defaultOpen aria-label="상태" options={[{ value: "a", label: "내용" }]} />,
};

it.each(Object.entries(popups))("opens a %s in the theme and motion of the section around it", async (_, popup) => {
  render(<section data-color-scheme="dark" data-motion="reduce">{popup}</section>);
  const inside = await screen.findByText("내용");
  expect(inside.closest("section")).toBeNull();
  expect(schemeOf(inside)).toBe("dark");
  expect(motionOf(inside)).toBe("reduce");
});

it.each(Object.entries(popups))("opens a %s with the page's own theme", async (_, popup) => {
  render(<main data-page-theme="summer-sale">{popup}</main>);
  const inside = await screen.findByText("내용");
  expect(inside.closest("main")).toBeNull();
  expect(inside.closest("[data-page-theme]")?.getAttribute("data-page-theme")).toBe("summer-sale");
});

it("leaves the popup to the page outside a section", async () => {
  render(popups.Popover);
  expect(schemeOf(await screen.findByText("내용"))).toBeUndefined();
});
