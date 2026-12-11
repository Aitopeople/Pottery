import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderStory, storyNames, type StoryModule } from "../../test/stories.tsx";
import { content } from "./content";
import { lastOfGuard } from "./parts/rules";
import type { InviteResult } from "./parts/types";
import { blockedTitle, emailsLabel, guardNote, inviteLabel, inviteSummary, leaveLabel, removeLabel, removeTitle, roleFor, sendLabel } from "./parts/words";
import * as stories from "./page.stories";
import item from "./registry-item.json";

const mod = stories as unknown as StoryModule;
const setLocale = (value?: string) => {
  if (value === undefined) delete (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;
  else (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ = value;
};
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (text: string) => new RegExp(`^${escape(text)}$`);

// The page keeps its tab and search in the URL; each test starts from a clean address.
beforeEach(() => window.history.replaceState(null, "", "/"));
afterEach(() => setLocale(undefined));

const you = content.members.find((m) => m.id === content.you)!;
const guardLabel = content.roles.find((r) => r.value === content.guard.role)!.label;
const other = content.members.find((m) => m.id !== content.you && m.role !== content.guard.role)!;

describe("members-page: the Korean example's part", () => {
  it("renders no MemberContact on the English page", () => {
    renderStory(mod, "Default");
    expect(screen.getByRole("table", { name: /Members of/ })).toBeTruthy();
    expect(document.querySelector('[data-slot="masked-value"]')).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Phone" })).toBeNull();
  });

  it("renders it on the Korean page, behind MaskedValue", async () => {
    setLocale("ko");
    vi.resetModules();
    const korean = (await import("./page.stories")) as unknown as StoryModule;
    renderStory(korean, "Default");
    expect(screen.getByRole("columnheader", { name: "휴대폰" })).toBeTruthy();
    expect(document.querySelectorAll('[data-slot="masked-value"]').length).toBeGreaterThan(0);
  });
});

describe("members-page: the guard, worked out from the rows", () => {
  it("the example has exactly one member of the guarded role, and it is the viewer", () => {
    expect([...lastOfGuard(content.members, content.guard.role)]).toEqual([you.id]);
  });

  it("does not offer to change the last one's role, and says why under it", () => {
    renderStory(mod, "Default");
    expect(screen.queryByRole("combobox", { name: roleFor(you.name) })).toBeNull();
    expect(screen.getByText(guardNote(guardLabel))).toBeTruthy();
    // Everyone else's role can change.
    expect(screen.getByRole("combobox", { name: roleFor(other.name) })).toBeTruthy();
  });

  it("blocks removing (leaving) the last one: why, what to do first, and nothing to confirm", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    await user.click(screen.getByRole("button", { name: leaveLabel(content.entity.place) }));
    const dialog = await screen.findByRole("alertdialog", { name: blockedTitle(you.name, true) });
    expect(dialog.textContent).toContain(guardLabel);
    expect(dialog.textContent).toContain(content.entity.place);
    expect(within(dialog).queryByRole("button", { name: /^(Leave|Remove)$/ })).toBeNull();
  });

  it("asks before removing anyone else, with a button that removes", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    await user.click(screen.getByRole("button", { name: exact(removeLabel(other.name)) }));
    const dialog = await screen.findByRole("alertdialog", { name: removeTitle(other.name, content.entity.place, false) });
    expect(within(dialog).getByRole("button", { name: "Remove" })).toBeTruthy();
  });

  it("lets the role change once someone else holds the guarded role too", () => {
    const two = { ...content, members: content.members.map((m) => (m.id === other.id ? { ...m, role: content.guard.role } : m)) };
    renderStory({ ...mod, Two: { args: { content: two } } } as StoryModule, "Two");
    expect(screen.getByRole("combobox", { name: roleFor(you.name) })).toBeTruthy();
    expect(screen.queryByText(guardNote(guardLabel))).toBeNull();
  });
});

describe("members-page: invitations", () => {
  it("lists the answer per address, with each outcome and the service's reason", async () => {
    const emails = ["a.new@example.test", "b.new@example.test", other.email, content.invites[0].email, "c.bounce@example.test"];
    const answer: InviteResult = {
      results: [
        { email: emails[0], outcome: "sent" },
        { email: emails[1], outcome: "no-seat" },
        { email: emails[2], outcome: "already-member" },
        { email: emails[3], outcome: "already-invited" },
        { email: emails[4], outcome: "failed", reason: "The mail server refused this address." },
      ],
    };
    const invite = vi.fn(() => Promise.resolve(answer));
    const user = userEvent.setup();
    renderStory({ ...mod, Answer: { args: { invite } } } as StoryModule, "Answer");
    await user.click(screen.getByRole("button", { name: exact(inviteLabel(content.entity)) }));
    await user.click(await screen.findByLabelText(emailsLabel()));
    await user.paste(emails.join("\n"));
    await user.click(screen.getByRole("button", { name: sendLabel() }));

    expect(invite).toHaveBeenCalledWith({ emails, role: content.invite.defaultRole });
    const dialog = await screen.findByRole("dialog", { name: inviteSummary(1, 5) });
    const items = within(dialog).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      `${emails[0]}Sent`,
      `${emails[1]}No seat left`,
      `${emails[2]}Already joined`,
      `${emails[3]}Already invited`,
      `${emails[4]}Not sentThe mail server refused this address.`,
    ]);
  });
});

/*
 * Design §7.2: the flows depend on content, not on the example's words. The stories are loaded again with
 * content.ts swapped for another domain's (a shop's operations team); every flow story is played the way
 * `pottery verify` plays it (targets by role and accessible name, a string matching as a case-insensitive
 * substring), and none of the academy's sample terms may show on the page.
 */
type FlowName = string | RegExp;
type Step =
  | { click: { role: string; name: FlowName } }
  | { fill: { label: FlowName; value: string } }
  | { select: { label: FlowName; option: FlowName } }
  | { press: string }
  | { waitFor: { role: string; name: FlowName } };
const matcher = (name: FlowName) => (typeof name === "string" ? new RegExp(escape(name), "i") : name);
const found = { timeout: 3000 };

async function play(steps: Step[]) {
  const user = userEvent.setup();
  for (const step of steps) {
    if ("click" in step) await user.click(await screen.findByRole(step.click.role, { name: matcher(step.click.name) }, found));
    else if ("fill" in step) {
      const field = await screen.findByLabelText(matcher(step.fill.label), undefined, found);
      await user.clear(field);
      await user.click(field);
      await user.paste(step.fill.value);
    } else if ("select" in step) {
      await user.click(await screen.findByLabelText(matcher(step.select.label), undefined, found));
      await user.click(await screen.findByRole("option", { name: matcher(step.select.option) }, found));
    } else if ("press" in step) await user.keyboard(`{${step.press}}`);
    else await screen.findByRole(step.waitFor.role, { name: matcher(step.waitFor.name) }, found);
  }
}

describe("members-page: the flows find their targets in another domain's content", async () => {
  vi.resetModules();
  vi.doMock("./content", () => import("./test/shop-team-content"));
  const shop = (await import("./page.stories")) as unknown as StoryModule;
  const shopContent = (await import("./test/shop-team-content")).content;
  vi.doUnmock("./content");
  vi.resetModules();
  const flows = storyNames(shop).filter((name) => typeof (shop[name] as { flow?: unknown }).flow === "function");
  const terms = item.meta.template.sampleTerms.map((t) => t.toLowerCase());

  it("plays every flow the page ships (the design's must-ship ones among them)", () => {
    expect(flows).toEqual(expect.arrayContaining(["PendingInvites", "InvitePartial", "LastAdminBlocked"]));
    expect(flows.length).toBeGreaterThanOrEqual(15);
  });

  it("the swapped content is the shop's", () => {
    expect(shopContent.entity.place).toBe("Brightside Goods operations");
  });

  for (const name of flows) {
    it(`${name} finds every target, and no sample term of the academy shows`, async () => {
      renderStory(shop, name);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(shopContent.text.title);
      await play((shop[name] as { flow: () => Step[] }).flow());
      const text = document.body.textContent!.toLowerCase();
      expect(terms.filter((t) => text.includes(t))).toEqual([]);
    });
  }
});
