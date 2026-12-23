import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { play, type Step } from "../../test/play";
import { renderStory, storyNames, type StoryModule } from "../../test/stories";
import { createFormat } from "@/lib/format";
import { contentIn } from "./content";
import { CalendarPage, type ScheduleEntry } from "./page";
import * as stories from "./page.stories";
import { localParts, onDay, overlaps, schedule, toInstant } from "./parts/schedule";

const f = createFormat();
const content = contentIn(f);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const booking = content.entries.find(row => row.id === "sound")!;
const overnight = content.entries.find(row => row.id === "night")!;
const zone = content.timeZone;

it("switches dates in the schedule's zone and treats midnight as an exclusive boundary", () => {
  const [seoul] = schedule(f, [overnight], zone);
  const [utc] = schedule(f, [overnight], "UTC");
  expect(onDay(seoul, "2026-12-14")).toBe(true);
  expect(onDay(seoul, "2026-12-15")).toBe(true);
  expect(onDay(utc, "2026-12-15")).toBe(false);
  const untilMidnight: ScheduleEntry = { ...overnight, kind: "booking", end: "2026-12-15T00:00:00+09:00" };
  expect(onDay(schedule(f, [untilMidnight], zone)[0], "2026-12-15")).toBe(false);
  expect(localParts("2027-01-01T06:45:00Z", "America/Los_Angeles")).toEqual({ day: "2026-12-31", time: "22:45" });
  expect(toInstant("2026-12-31", "22:45", "America/Los_Angeles")).toBe("2027-01-01T06:45:00.000Z");
});

it("rejects local times that skip or repeat and retains an unchanged instant in a repeated hour", () => {
  const ny = "America/New_York";
  expect(toInstant("2026-03-08", "02:30", ny)).toBeUndefined();
  expect(toInstant("2026-11-01", "01:30", ny)).toBeUndefined();
  const later = "2026-11-01T01:30:00-05:00";
  expect(toInstant("2026-11-01", "01:30", ny, later)).toBe(later);
  expect(toInstant("2026-03-08", "03:00", ny)).toBe("2026-03-08T07:00:00.000Z");
});

it("allows adjacent bookings, deadlines and self edits, but catches an overlap across offsets", () => {
  const next: ScheduleEntry = { kind: "booking", id: "next", title: "Next", start: "2026-12-14T01:00:00Z", end: "2026-12-14T03:00:00Z" };
  expect(overlaps(booking, next)).toBe(false);
  expect(overlaps(booking, { ...next, start: "2026-12-14T00:59:00Z" })).toBe(true);
  expect(overlaps(booking, { ...booking, kind: "deadline", id: "due", end: undefined })).toBe(false);
  expect(overlaps(booking, booking)).toBe(false);
});

it("retains selection on the second day of a booking when moving through the list and cancelling an edit", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  await user.click(button(/Midnight radio/));
  const selected = button(/^14, .*December 14/);
  selected.focus();
  await user.keyboard("{ArrowRight}{Enter}");
  expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("Dec 15, 2026");
  expect(screen.queryByText("Sound check")).toBeNull();
  await user.click(button("List"));
  expect(button(/Midnight radio/).getAttribute("aria-pressed")).toBe("true");
  await user.click(button("Calendar"));
  expect(button(/^15, .*Selected/)).toBeTruthy();
  await user.click(button(/Edit event/));
  expect(document.activeElement).toBe(screen.getByLabelText("Event title"));
  await user.click(button("Cancel"));
  expect(document.activeElement).toBe(button(/Edit event/));
  expect(button(/^15, .*Selected/)).toBeTruthy();
});

it("keeps conflicting input, lets the user recover by changing the time, then restores focus", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  await user.click(button("Add event"));
  await user.type(screen.getByLabelText("Event title"), "Studio setup");
  await user.click(button("Save"));
  expect(screen.getByText(/overlaps/).textContent).toContain("Sound check");
  expect(screen.getByDisplayValue("Studio setup")).toBeTruthy();
  const start = within(screen.getByRole("group", { name: "Start time" })).getByRole("spinbutton", { name: "Hour" });
  expect(document.activeElement).toBe(start);
  await user.keyboard("{ArrowDown}");
  const end = within(screen.getByRole("group", { name: "End time" })).getByRole("spinbutton", { name: "Hour" });
  end.focus();
  await user.keyboard("{ArrowDown}");
  await user.click(button("Save"));
  expect(document.activeElement).toBe(button(/Studio setup/));
  expect(screen.getByText("Event saved.")).toBeTruthy();
});

it("keeps a rejected deadline draft and prevents duplicate writes", async () => {
  const user = userEvent.setup();
  let reject!: () => void;
  const save = vi.fn().mockReturnValueOnce(new Promise<void>((_, fail) => { reject = fail; })).mockResolvedValue(undefined);
  render(<CalendarPage onSave={save} />);
  await user.click(button(/Send the final mix/));
  await user.click(button(/Edit event/));
  await user.type(screen.getByLabelText("Event title"), " today");
  await user.click(button("Save"));
  await user.click(button("Saving…"));
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => reject());
  expect(screen.getByRole("alert").textContent).toContain("Try saving again");
  expect(screen.getByDisplayValue("Send the final mix today")).toBeTruthy();
  await user.click(button("Save"));
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[1][0]).toEqual({ ...content.entries.find(item => item.id === "mix"), title: "Send the final mix today" });
});

it("omits writes when read only", async () => {
  const user = userEvent.setup();
  render(<CalendarPage readOnly />);
  await user.click(button(/Sound check/));
  expect(screen.queryByRole("button", { name: /Add event|Edit event/ })).toBeNull();
});

it("blocks stale drafts and closes the editor if an event is removed or access changes", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const props = { onSave: save, defaultView: "list" as const };
  const { rerender } = render(<CalendarPage {...props} />);
  await user.click(button(/Sound check/));
  await user.click(button("Edit event"));
  await user.type(screen.getByLabelText("Event title"), " - revised");
  const entries = content.entries.map(row => row.id === booking.id ? { ...row, title: "Changed" } : row);
  rerender(<CalendarPage {...props} content={{ ...content, entries }} />);
  expect(screen.getByRole("alert").textContent).toContain("changed elsewhere");
  expect(screen.getByDisplayValue("Sound check - revised")).toBeTruthy();
  await user.click(button("Save"));
  expect(save).not.toHaveBeenCalled();
  rerender(<CalendarPage {...props} content={{ ...content, entries: [] }} />);
  expect(screen.queryByLabelText("Event title")).toBeNull();
  rerender(<CalendarPage {...props} />);
  await user.click(button("Add event"));
  rerender(<CalendarPage {...props} readOnly />);
  rerender(<CalendarPage {...props} />);
  expect(screen.queryByLabelText("Event title")).toBeNull();
  expect(button("Add event")).toBeTruthy();
});

it("ignores an old save response after read access changes", async () => {
  const user = userEvent.setup();
  let finish!: () => void;
  const save = () => new Promise<void>(resolve => { finish = resolve; });
  const { rerender } = render(<CalendarPage defaultView="list" onSave={save} />);
  await user.click(button(/Sound check/));
  await user.click(button("Edit event"));
  await user.click(button("Save"));
  rerender(<CalendarPage defaultView="list" onSave={save} readOnly />);
  rerender(<CalendarPage defaultView="list" onSave={save} />);
  await user.click(button("Add event"));
  await act(async () => finish());
  expect(screen.getByLabelText("Event title")).toBeTruthy();
  expect(screen.queryByText("Event saved.")).toBeNull();
});

it("plays all state transitions", async () => {
  const mod = stories as unknown as StoryModule;
  for (const name of storyNames(mod)) {
    const { flow } = mod[name] as { flow?: () => Step[] };
    if (!flow) continue;
    const view = renderStory(mod, name);
    await play(flow());
    if (name === "Conflict") expect(screen.getByText(/overlaps/)).toBeTruthy();
    if (name === "SaveFailed") expect(screen.getByRole("alert")).toBeTruthy();
    if (name === "SaveRetried") {
      expect(document.activeElement).toBe(button(/Team review/));
      expect(screen.queryByRole("alert")).toBeNull();
    }
    view.unmount();
  }
});

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", async () => {
  document.documentElement.lang = "ko";
  try {
    const user = userEvent.setup();
    render(<CalendarPage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("녹음실 일정");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("2026년 12월 14일");
    expect(screen.getByText("오전 9:30 – 오전 10:00")).toBeTruthy();
    // The zone's IANA name is all that is not Korean.
    expect(said().replaceAll("Asia/Seoul", "")).not.toMatch(/[a-z]{2}/i);
    await user.click(button("일정 추가"));
    expect(screen.getByLabelText("일정 제목")).toBeTruthy();
    expect(said().replaceAll("Asia/Seoul", "")).not.toMatch(/[a-z]{2}/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
