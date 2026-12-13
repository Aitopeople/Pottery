import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { content, sampleFigures, samples } from "./content";
import { DashboardOverviewPage, type OverviewData } from "./page";

it("ignores a late failure after the next period has loaded", async () => {
  const user = userEvent.setup();
  let fail!: (error: Error) => void;
  const old = new Promise<OverviewData>((_, reject) => { fail = reject; });
  const source = vi.fn().mockReturnValueOnce(old).mockReturnValue(sampleFigures(samples.noData));
  render(<DashboardOverviewPage source={source} />);
  await user.click(screen.getByRole("combobox", { name: "Period" }));
  await user.click(await screen.findByRole("option", { name: content.periods[1].label }));
  expect(await screen.findByText(content.empty.title)).toBeTruthy();
  await act(async () => fail(new Error("older request failed")));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText(content.empty.title)).toBeTruthy();
});
