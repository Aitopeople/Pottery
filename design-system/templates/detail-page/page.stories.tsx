import type { ComponentType } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, samplesIn, type Entry } from "./content";
import { DetailPage, type RunTransition } from "./page";

const f = createFormat();
const content = contentIn(f);
const samples = samplesIn(f);

/** The app's ToastProvider, which the notice that a move is done needs. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider>
    <Story />
  </ToastProvider>
);

/** Stand-in services: one that moves the record on, one that never answers, one that fails. */
const transitions: Record<"ok" | "never" | "fails", RunTransition> = {
  ok: (t, record) => Promise.resolve({ ...record, [content.statusField]: t.to } as Entry),
  never: () => new Promise(() => {}),
  fails: () => Promise.reject(new Error("offline")),
};
const allow = () => true;
const refuse = () => false;

// The flows name fields and moves from content, so they still work when content.ts is rewritten.
const personal = content.sections.flatMap((s) => s.fields).find((field) => field.personal);
const personalTerm = personal?.term ?? "";
const show = f.text({ en: `Show ${personalTerm.toLowerCase()}`, ko: `${personalTerm} 보기` });
const hide = f.text({ en: `Hide ${personalTerm.toLowerCase()}`, ko: `${personalTerm} 숨기기` });
const confirmed = content.transitions.find((t) => t.confirm && t.from.includes(String(content.record[content.statusField])))!;
const openConfirm = { click: { role: "button", name: confirmed.label } };
const confirm = { click: { role: "button", name: confirmed.confirm!.action } };

const withRecord = (record: Entry) => ({ content: { ...content, record } });

export default {
  title: "Templates/Detail page",
  component: DetailPage,
  decorators: [withToasts],
  // Personal data is masked in the Korean stories, where the law asks for it; English shows it plainly.
  args: { content, transition: transitions.ok, onReveal: f.text({ en: undefined, ko: allow }) },
};

/** An active record: its state and identifier under the name, the one move open from here, its numbers, fields and history. */
export const Default = {};

/** A dormant record: what dormant means above the fields; restoring is the primary move, suspending the other. */
export const Dormant = { args: withRecord(samples.dormant) };

/** A suspended record: the notice says what it blocks; lifting the suspension is the move. */
export const Suspended = { args: withRecord(samples.suspended) };

/** A closed record: nothing can happen next, so there are no actions; the notice says why. */
export const Closed = { args: withRecord(samples.withdrawn) };

/** The record is on its way: the real section headings over Skeleton fields, and no actions yet. */
export const Loading = { args: { status: "loading" } };

/** The record could not be loaded: what happened, and Try again. */
export const LoadError = { args: { status: "error" } };

/** No record at this address: said in the record's words, with the way back to the list. */
export const NotFound = { args: { status: "not-found" } };

/** A record this person may not see: who can, and the way back to the list. */
export const Forbidden = { args: { status: "forbidden" } };

/** The history is still on its way while the record shows. */
export const ActivityLoading = { args: { activityStatus: "loading" } };

/** Only the history failed: the record stays, and the history's card says so with Try again. */
export const ActivityError = { args: { activityStatus: "error" } };

/** The worst real values: a long name and email, an address and a note that fill their rows, a ten-digit total. */
export const LongText = { args: withRecord(samples.longest) };

/** A record with nothing optional filled in: dashes read as "Not provided", zeros, and no history yet. */
export const Sparse = {
  args: { content: { ...content, record: samples.sparse, activity: content.activity && { ...content.activity, events: [] } } },
};

/** Personal data masked, and revealed when the product allows it (flow). */
export const RevealPersonal = {
  args: { onReveal: allow },
  flow: () => [{ click: { role: "button", name: show } }, { waitFor: { role: "button", name: hide } }],
};

/** A reveal the product refuses: the value stays hidden, and the refusal is said under it (flow). */
export const RevealRefused = {
  args: { onReveal: refuse },
  flow: () => [{ click: { role: "button", name: show } }, { waitFor: { role: "button", name: show } }],
};

/** A move that takes something away asks first, saying what will happen (flow). */
export const ConfirmTransition = {
  flow: () => [openConfirm, { waitFor: { role: "alertdialog", name: confirmed.confirm!.title } }],
};

/** The move takes a while: its button says so and keeps focus, and the dialog stays until it is done (flow). */
export const TransitionPending = {
  args: { transition: transitions.never },
  flow: () => [openConfirm, confirm, { waitFor: { role: "button", name: confirmed.pending } }],
};

/** The move failed: the dialog stays open, says so, and the same button tries again; the record is unchanged (flow). */
export const TransitionFailed = {
  args: { transition: transitions.fails },
  flow: () => [openConfirm, confirm, { waitFor: { role: "alert", name: confirmed.failed } }],
};

/** The move is done: a toast says so, and the state and actions change with the record (flow). */
export const TransitionDone = {
  flow: () => [openConfirm, confirm, { waitFor: { role: "dialog", name: confirmed.done } }],
};
