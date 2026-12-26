import { createFormat } from "@/lib/format";
import { contentIn, samples } from "./content";
import { StatusPage } from "./page";

const content = contentIn(createFormat());

// The stories never reload or leave the preview: retrying and going back do nothing here.
const stay = () => {};

export default {
  title: "Templates/Status page",
  component: StatusPage,
  args: { content, kind: "not-found", onRetry: stay, onBack: stay },
};

/** 404: the address leads nowhere. Home first, then back; the code and the address under "For support". */
export const NotFound = { args: { reference: { path: samples.failure.path } } };

/** 403: signed in, but not allowed. Asking for access first, home beside it. */
export const Forbidden = { args: { kind: "forbidden", reference: { path: samples.failure.path } } };

/** Only a home link is known: forbidden offers home alone, and still is no dead end. */
export const HomeOnly = {
  args: { kind: "forbidden", content: { ...content, access: undefined, support: undefined, statusUpdates: undefined } },
};

/** 500: not the person's fault. Try again first; the code, a reference and the time for support. */
export const ServerError = { args: { kind: "server-error", reference: samples.failure } };

/** Planned maintenance with a known end: when it started and when it is expected back, and where news is posted. */
export const Maintenance = { args: { kind: "maintenance", maintenance: samples.maintenance } };

/** Maintenance whose end nobody knows yet: said plainly, never guessed. */
export const MaintenanceOpenEnded = { args: { kind: "maintenance", maintenance: { from: samples.maintenance.from, until: null } } };

/** The longest real details: a deep link with a query and a long reference wrap inside their lines. */
export const LongText = { args: { kind: "server-error", reference: samples.longest } };
