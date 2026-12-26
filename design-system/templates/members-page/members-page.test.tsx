import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderCommits } from "../../test/first-commit.tsx";
import { play, type Step } from "../../test/play.ts";
import { renderStory, storyNames, type StoryModule } from "../../test/stories.tsx";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, sampleNow } from "./content";
import { MembersPage, type MembersPageProps } from "./page";
import { InviteDialog, type InviteDialogProps } from "./parts/InviteDialog";
import { RemoveMember } from "./parts/RemoveMember";
import { lastOfGuard } from "./parts/rules";
import type { InviteResult } from "./parts/types";
import { blockedTitle, emailsLabel, guardNote, inviteLabel, inviteSummary, leaveLabel, removeLabel, removeTitle, roleFor, sendLabel } from "./parts/words";
import * as stories from "./page.stories";
import item from "./registry-item.json";

const f = createFormat();
const content = contentIn(f);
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

describe("members-page on a product's Korean page", () => {
  const services = { invite: async () => ({ results: [] }), changeRole: async () => {}, removeMember: async () => {}, resendInvite: async () => {}, revokeInvite: async () => {} };
  const page = (props: Partial<MembersPageProps> = {}) => (
    <PotteryProvider timeZone="Asia/Seoul"><ToastProvider><MembersPage now={sampleNow} {...services} {...props} /></ToastProvider></PotteryProvider>
  );
  const phone = (name: string) => within(screen.getByRole("group", { name: `${name}의 휴대폰` }));
  beforeEach(() => { document.documentElement.lang = "ko"; });
  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
  });

  it("writes Korean text, times and dates in the app's time zone", async () => {
    const korean = contentIn(createFormat());
    // 00:20 on the 18th in Seoul, still the 17th in UTC.
    const invites = [{ ...korean.invites[0], expiresAt: new Date(Date.UTC(2026, 11, 17, 15, 20)) }];
    render(page({ content: { ...korean, invites } }));
    const text = () => document.body.textContent!;
    for (const ko of ["단풍언덕 수학학원", "마지막 활동", "4분 전", "아직 없음", "12석 중 9석 사용", "3석 남았어요", "원장이 한 명뿐이에요"]) expect(text()).toContain(ko);
    const english = /\b(Members?|Role|Invite|Remove|Leave|Seats?|left|ago|yesterday|Phone|Show|Email|Sent|Expires|Resend|Dec)\b/g;
    expect(text().match(english)).toBeNull();
    await userEvent.setup().click(screen.getByRole("tab", { name: /초대 대기/ }));
    expect(await screen.findByText("12월 18일")).toBeTruthy();
    expect(text().match(english)).toBeNull();
  });

  it("loads contacts masked, and shows the full one only once the server answered it", async () => {
    const korean = contentIn(createFormat());
    expect(korean.contacts.length).toBeGreaterThan(0);
    expect(JSON.stringify(korean)).not.toMatch(/010-?\d{4}/);
    const [first, second] = korean.contacts.map((c) => korean.members.find((m) => m.id === c.member)!);
    const revealContact = vi.fn(async (id: string) => (id === first.id ? "010-2481-7730" : null));
    const user = userEvent.setup();
    render(page({ revealContact }));
    expect(revealContact).not.toHaveBeenCalled();
    await user.click(phone(first.name).getByRole("button", { name: "보기" }));
    expect(await phone(first.name).findByText("010-2481-7730")).toBeTruthy();
    await user.click(phone(first.name).getByRole("button", { name: "숨기기" }));
    expect(document.body.textContent).not.toContain("010-2481-7730");
    await user.click(phone(second.name).getByRole("button", { name: "보기" }));
    expect(await phone(second.name).findByText("이 정보를 볼 권한이 없어요.")).toBeTruthy();
    expect(revealContact.mock.calls).toEqual([[first.id], [second.id]]);
  });

  it("keeps contacts masked without a service, and says a service that failed can be asked again", async () => {
    const { rerender } = render(page());
    expect(document.body.textContent).toContain("010-****-7730");
    expect(screen.queryByRole("button", { name: "보기" })).toBeNull();
    rerender(page({ revealContact: () => Promise.reject(new Error("offline")) }));
    await userEvent.setup().click(phone("김하나").getByRole("button", { name: "보기" }));
    expect(await screen.findByText("권한을 확인하지 못했어요. 다시 시도해 주세요.")).toBeTruthy();
  });
});

describe("members-page: the guard, worked out from the rows", () => {
  it("the example has exactly one member of the guarded role, and it is the viewer", () => {
    expect([...lastOfGuard(content.members, content.guard.role)]).toEqual([you.id]);
  });

  it("does not offer to change the last one's role, and says why under it", () => {
    renderStory(mod, "Default");
    expect(screen.queryByRole("combobox", { name: roleFor(f, you.name) })).toBeNull();
    expect(screen.getByText(guardNote(f, guardLabel))).toBeTruthy();
    // Everyone else's role can change.
    expect(screen.getByRole("combobox", { name: roleFor(f, other.name) })).toBeTruthy();
  });

  it("blocks removing (leaving) the last one: why, what to do first, and nothing to confirm", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    await user.click(screen.getByRole("button", { name: leaveLabel(f, content.entity.place) }));
    const dialog = await screen.findByRole("alertdialog", { name: blockedTitle(f, you.name, true) });
    expect(dialog.textContent).toContain(guardLabel);
    expect(dialog.textContent).toContain(content.entity.place);
    expect(within(dialog).queryByRole("button", { name: /^(Leave|Remove)$/ })).toBeNull();
  });

  it("asks before removing anyone else, with a button that removes", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    await user.click(screen.getByRole("button", { name: exact(removeLabel(f, other.name)) }));
    const dialog = await screen.findByRole("alertdialog", { name: removeTitle(f, other.name, content.entity.place, false) });
    expect(within(dialog).getByRole("button", { name: "Remove" })).toBeTruthy();
  });

  it("lets the role change once someone else holds the guarded role too", () => {
    const two = { ...content, members: content.members.map((m) => (m.id === other.id ? { ...m, role: content.guard.role } : m)) };
    renderStory({ ...mod, Two: { args: { content: two } } } as StoryModule, "Two");
    expect(screen.getByRole("combobox", { name: roleFor(f, you.name) })).toBeTruthy();
    expect(screen.queryByText(guardNote(f, guardLabel))).toBeNull();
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
    await user.click(screen.getByRole("button", { name: exact(inviteLabel(f, content.entity)) }));
    await user.click(await screen.findByLabelText(emailsLabel(f)));
    await user.paste(emails.join("\n"));
    await user.click(screen.getByRole("button", { name: sendLabel(f) }));

    expect(invite).toHaveBeenCalledWith({ emails, role: content.invite.defaultRole });
    const dialog = await screen.findByRole("dialog", { name: inviteSummary(f, 1, 5) });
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
describe("members-page: nothing from before shows, even for one frame", () => {
  const services = { changeRole: async () => {}, removeMember: async () => {}, resendInvite: async () => {}, revokeInvite: async () => {} };

  it("shows the loaded members at once, never the ones the page had before", () => {
    const page = (props: Partial<MembersPageProps>) => <ToastProvider><MembersPage now={sampleNow} invite={async () => ({ results: [] })} {...services} {...props} /></ToastProvider>;
    const view = renderCommits(page({ status: "loading" }));
    const loaded = { ...content, members: [you, { ...other, id: "loaded", name: "Loaded Person" }], invites: [] };
    const first = view.show(page({ content: loaded }));
    expect(first).toContain("Loaded Person");
    expect(first).not.toContain(other.name);
  });

  it("opens the invitation empty after one that ended with results", async () => {
    const user = userEvent.setup();
    const dialog = (props: Partial<InviteDialogProps>) => (
      <InviteDialog open onOpenChange={() => {}} entity={content.entity} roles={content.roles} defaultRole={content.invite.defaultRole} expiresInDays={7}
        invite={async () => ({ results: [{ email: "a@example.com", outcome: "failed" }] })} onInvited={() => {}} {...props} />
    );
    const view = renderCommits(dialog({}));
    await user.click(screen.getByLabelText(new RegExp(emailsLabel(f))));
    await user.paste("a@example.com");
    await user.click(screen.getByRole("button", { name: new RegExp(`^${sendLabel(f)}`) }));
    await screen.findByText(inviteSummary(f, 0, 1));
    view.show(dialog({ open: false }));
    const first = view.show(dialog({ open: true }));
    expect(first).toContain(emailsLabel(f));
    expect(first).not.toContain("a@example.com");
  });

  it("asks about the member just chosen, not the one asked about before", () => {
    const dialog = (name: string | null) => <RemoveMember target={name === null ? null : { name, self: false }} onClose={() => {}} place="Maple" remove={async () => {}} />;
    const view = renderCommits(dialog("First Person"));
    view.show(dialog(null));
    const first = view.show(dialog("Second Person"));
    expect(first).toContain("Second Person");
    expect(first).not.toContain("First Person");
  });
});

describe("members-page: the flows find their targets in another domain's content", async () => {
  vi.resetModules();
  vi.doMock("./content", () => import("./test/shop-team-content"));
  const shop = (await import("./page.stories")) as unknown as StoryModule;
  const shopContent = (await import("./test/shop-team-content")).contentIn(f);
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
