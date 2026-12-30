import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

afterEach(() => {
  document.documentElement.lang = "en";
});

const day = (d: number, h = 9) => new Date(2026, 11, d, h, 0);

describe("Timeline", () => {
  it("keeps undated events after dated ones without inventing a time", () => {
    render(
      <Timeline label="History">
        <TimelineItem time={new Date(Number.NaN)} actor="System">Imported</TimelineItem>
        <TimelineItem time={day(8)}>Today</TimelineItem>
        <TimelineItem time={Number.MAX_VALUE}>Unknown time</TimelineItem>
      </Timeline>,
    );
    const entries = screen.getAllByRole("listitem");
    expect(entries.map((item) => item.querySelector('[data-slot="timeline-content"]')?.textContent)).toEqual(["Today", "Imported", "Unknown time"]);
    expect(document.querySelectorAll("time")).toHaveLength(1);
    expect(within(entries[1]).getByText("System")).toBeTruthy();
  });

  it("is a named list, newest first whatever the order given, same times keeping theirs", () => {
    render(
      <Timeline label="Account history">
        <TimelineItem time={day(1)}>Joined</TimelineItem>
        <TimelineItem time={day(8)}>Changed the plan</TimelineItem>
        <TimelineItem time={day(5)}>Placed an order</TimelineItem>
        <TimelineItem time={day(5).getTime()}>Left a review</TimelineItem>
      </Timeline>,
    );
    const list = screen.getByRole("list", { name: "Account history" });
    const items = within(list).getAllByRole("listitem").map((li) => li.querySelector('[data-slot="timeline-content"]')?.textContent);
    expect(items).toEqual(["Changed the plan", "Placed an order", "Left a review", "Joined"]);
  });

  it("writes who and when, with a machine-readable time", () => {
    document.documentElement.lang = "ko";
    render(
      <Timeline label="계정 기록">
        <TimelineItem time={new Date(2026, 6, 16, 21, 41)} actor="김서연">
          휴대폰 번호를 바꿨어요
        </TimelineItem>
      </Timeline>,
    );
    expect(screen.getByText("김서연")).toBeTruthy();
    const time = document.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe(new Date(2026, 6, 16, 21, 41).toISOString());
    expect(time.textContent).toBe("7월 16일 (목) 오후 9:41");
  });

  it("leaves the actor out when there is none", () => {
    render(
      <Timeline label="History">
        <TimelineItem time={day(2)}>Sent the renewal reminder</TimelineItem>
      </Timeline>,
    );
    expect(document.querySelector('[data-slot="timeline-actor"]')).toBeNull();
  });

  it("says there is no activity instead of an empty list", () => {
    const { rerender } = render(<Timeline label="History" />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("No activity yet")).toBeTruthy();
    rerender(<Timeline label="History" labels={{ empty: "아직 기록이 없어요" }} />);
    expect(screen.getByText("아직 기록이 없어요")).toBeTruthy();
    rerender(<Timeline label="History" empty="Nothing has happened to this order yet" />);
    expect(screen.getByText("Nothing has happened to this order yet")).toBeTruthy();
  });
});

it("keeps undated events last or preserves an explicit editorial order", () => {
  const entries = <TimelineItem time={null} unknownTime="Pending">TBC</TimelineItem>;
  const show = (order: "given" | "oldest") => <Timeline label="Events" order={order}>
    {entries}<TimelineItem time={2}>Later</TimelineItem><TimelineItem time={1}>Earlier</TimelineItem>
  </Timeline>;
  const { rerender } = render(show("oldest"));
  expect(screen.getAllByRole("listitem").map(el => el.lastElementChild?.lastElementChild?.textContent)).toEqual(["Earlier", "Later", "TBC"]);
  expect(document.querySelectorAll("time")).toHaveLength(2);
  rerender(show("given"));
  expect(screen.getAllByRole("listitem")[0].textContent).toContain("Pending");
});
