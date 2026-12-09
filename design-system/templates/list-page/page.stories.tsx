import { sample } from "@/lib/sample";
import { content, longRows, noMatch } from "./content";
import { ListPage } from "./page";

export default {
  title: "Templates/List page",
  component: ListPage,
  args: { content },
};

// The flows name rows and actions from content, so they still work when content.ts is rewritten.
const first = content.rowId(content.rows[0]);
const second = content.rowId(content.rows[1]);
const lastAction = content.rowActions?.at(-1)?.label ?? "";
const select = (id: string) => sample({ en: `Select ${id}`, ko: `${id} 선택` });

/** A first page of the records, pagination below. */
export const Default = {};

/** Nothing has been made yet: what this list will hold, and the first thing to do. No toolbar: there is nothing to search. */
export const EmptyFirstUse = { args: { content: { ...content, rows: [] } } };

/** The search matches nothing: the message stands outside the table, repeats the search and offers to clear it. */
export const NoResults = { args: { defaultQuery: noMatch } };

/** The first load: the real headers over Skeleton rows, one page tall. */
export const Loading = { args: { status: "loading" } };

/** The records could not be loaded: what happened, and Try again. The search stays usable. */
export const ErrorRetry = { args: { status: "error" } };

/** The worst real rows first: text of extreme length wraps in its cell; a nine-figure amount stays on one line. */
export const LongText = { args: { content: { ...content, rows: [...longRows, ...content.rows] } } };

/** The first row's actions menu, opened the way a person opens it: `pottery verify` plays the flow. */
export const RowActions = {
  flow: () => [
    { click: { role: "button", name: sample({ en: `Actions for ${first}`, ko: `${first} 작업` }) } },
    { waitFor: { role: "menuitem", name: lastAction } },
  ],
};

/** Two rows selected: BulkActions appears above the table and says how many. */
export const BulkSelection = {
  flow: () => [
    { click: { role: "checkbox", name: select(first) } },
    { click: { role: "checkbox", name: select(second) } },
    { waitFor: { role: "button", name: content.bulkActions?.[0]?.label(2) ?? "" } },
  ],
};
