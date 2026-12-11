import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderStory, storyNames, type StoryModule } from "../../test/stories.tsx";
import { content, samples } from "./content";
import * as stories from "./page.stories";
import { formWords } from "./parts/formWords";
import { authMessages, authTitles } from "./parts/navigation";
import type { AuthServices } from "./parts/types";

const mod = stories as unknown as StoryModule;
const words = formWords();
const notices = authMessages();

describe("auth-page: the product's sign-in providers", () => {
  it("omits the Korean sign-in providers in English", () => {
    renderStory(mod, "WithProviders");
    expect(screen.queryByRole("group", { name: notices.providers })).toBeNull();
    expect(screen.queryByRole("link", { name: /카카오|네이버/ })).toBeNull();
  });

  it("uses the two Korean sign-in destinations from content", async () => {
    vi.stubGlobal("__POTTERY_LOCALE__", "ko");
    vi.resetModules();
    try {
      const koStories = (await import("./page.stories")) as unknown as StoryModule;
      const { content: ko } = await import("./content");
      renderStory(koStories, "WithProviders");
      expect(ko.providers.map((p) => p.id)).toEqual(["kakao", "naver"]);
      for (const provider of ko.providers) {
        expect(screen.getByRole("link", { name: provider.label }).getAttribute("href")).toBe(provider.href);
      }
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });
});

describe("auth-page: recovery", () => {
  it("keeps the identifier but clears the password after a rejected sign-in", async () => {
    const user = userEvent.setup();
    renderStory(mod, "SignInWrong");
    const identifier = screen.getByLabelText(content.identifier.label) as HTMLInputElement;
    const password = screen.getByLabelText(words.password, { exact: true }) as HTMLInputElement;
    await user.type(identifier, samples.identifier);
    await user.type(password, samples.password);
    await user.click(screen.getByRole("button", { name: words.signIn }));
    await screen.findByRole("alert", { name: words.invalidCredentials });
    expect(identifier.value).toBe(samples.identifier);
    expect(password.value).toBe("");
  });

  it("takes an expired reset link to the request form without asking for a new password", async () => {
    const user = userEvent.setup();
    renderStory(mod, "ResetExpiredLink");
    expect(screen.queryByLabelText(words.newPassword)).toBeNull();
    await user.click(screen.getByRole("button", { name: notices.forgot }));
    expect(screen.getByRole("heading", { level: 1, name: authTitles()["forgot-password"] })).toBeTruthy();
    await user.type(screen.getByLabelText(content.identifier.label), samples.longIdentifier);
    await user.click(screen.getByRole("button", { name: words.sendLink }));
    expect(await screen.findByRole("status", { name: words.sent })).toBeTruthy();
  });

  it("offers a fresh link if the original one expires while the password is being changed", async () => {
    const user = userEvent.setup();
    const setPassword = vi.fn(async () => ({ status: "expired" }));
    renderStory({ ...mod, Expired: { args: { kind: "reset-password", setPassword } } }, "Expired");
    await user.type(screen.getByLabelText(words.newPassword), samples.password);
    await user.click(screen.getByRole("button", { name: words.setPassword }));
    await screen.findByRole("alert", { name: notices.expired });
    expect(setPassword).toHaveBeenCalledWith(samples.password);
    expect(screen.queryByLabelText(words.newPassword)).toBeNull();
    expect(screen.getByRole("button", { name: notices.forgot })).toBeTruthy();
  });

  it("stays on password recovery if an earlier sign-in response arrives after the user leaves", async () => {
    const user = userEvent.setup();
    let finish!: (result: Awaited<ReturnType<AuthServices["signIn"]>>) => void;
    const pending = new Promise<Awaited<ReturnType<AuthServices["signIn"]>>>((resolve) => { finish = resolve; });
    renderStory({ ...mod, Slow: { args: { signIn: () => pending } } }, "Slow");
    await user.type(screen.getByLabelText(content.identifier.label), samples.identifier);
    await user.type(screen.getByLabelText(words.password, { exact: true }), samples.password);
    await user.click(screen.getByRole("button", { name: words.signIn }));
    await user.click(screen.getByRole("button", { name: notices.back }));
    await act(async () => finish({ status: "ok" }));
    expect(screen.getByRole("heading", { level: 1, name: authTitles()["forgot-password"] })).toBeTruthy();
    expect(screen.queryByRole("link", { name: content.product.home.label })).toBeNull();
  });

  it("uses the cooldown supplied by the resend service and prevents a second request", async () => {
    const user = userEvent.setup();
    const resendCode = vi.fn(async () => ({ status: "sent", retryAfter: 90 }));
    renderStory({ ...mod, Cooldown: { args: { kind: "verify-code", resendCode } } }, "Cooldown");
    const button = screen.getByRole("button", { name: words.resendCode });
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now());
    try {
      await user.click(button);
      await screen.findByRole("status", { name: words.resent });
      await user.click(button);
      expect(resendCode).toHaveBeenCalledTimes(1);
      expect(document.body.textContent).toContain(words.resendWait(90));
    } finally {
      clock.mockRestore();
    }
  });
});

// All shipped flows must also work for a product with operator IDs, a different password rule,
// four-digit codes, and its own recovery links. Match roles and labels as the preview does.
type Step =
  | { fill: { label: RegExp; value: string } }
  | { click: { role: string; name: RegExp } }
  | { press: string }
  | { waitFor: { role: string; name: RegExp } };

async function play(steps: Step[]) {
  const user = userEvent.setup();
  for (const step of steps) {
    if ("click" in step) await user.click(await screen.findByRole(step.click.role, { name: step.click.name }));
    else if ("press" in step) await user.keyboard(step.press);
    else if ("waitFor" in step) await screen.findByRole(step.waitFor.role, { name: step.waitFor.name });
    else {
      const field = await screen.findByLabelText(step.fill.label);
      await user.clear(field);
      await user.type(field, step.fill.value);
    }
  }
}

describe("auth-page: the stories work after replacing content", async () => {
  vi.resetModules();
  vi.doMock("./content", () => import("./test/print-desk-content"));
  const printDesk = (await import("./page.stories")) as unknown as StoryModule;
  vi.doUnmock("./content");
  vi.resetModules();
  for (const name of storyNames(printDesk)) {
    it(name, async () => {
      renderStory(printDesk, name);
      expect(screen.getByText("Print desk")).toBeTruthy();
      const flow = (printDesk[name] as { flow?: () => Step[] }).flow;
      if (flow) await play(flow());
      expect(document.body.textContent).not.toContain("Harbor");
    });
  }
});
