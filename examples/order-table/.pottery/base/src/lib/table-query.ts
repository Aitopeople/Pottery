import * as React from "react";

/*
 * The state of a list page (page, page size, sort, tab, filters), kept in the URL's search parameters so a
 * reload, a shared link and the back button bring the same list back. It never fetches: the page passes
 * `state` to whatever loads its data. On its own it uses the browser's `location` and `history`. An app with a
 * client-side router passes it as `router`: a router changes the address without telling the page, and keeps
 * its own copy, so writing past it makes the two disagree.
 *
 * In the URL:
 *   page=3  pageSize=50  sort=-createdAt (a minus for descending)  tab=collecting  from=2026-12-01  ids=A&ids=B
 * Only values that differ from the defaults are written, and an empty parameter (`sort=`, `from=`) means
 * "none" where the default is something. Parameters the list does not own are left alone.
 */

export type TableSortDirection = "asc" | "desc";

/** The column a list is sorted by. The same shape as DataTable's `sort`. */
export interface TableSort {
  key: string;
  direction: TableSortDirection;
}

/** A filter is text or a list of text; dates go in as ISO strings (`2026-12-01`). Empty is `undefined`, `""` or `[]`. */
export type TableFilterValue = string | string[] | undefined;
export type TableFilters = Record<string, TableFilterValue>;

export interface TableQueryState<F extends TableFilters = TableFilters> {
  /** From 1. */
  page: number;
  pageSize: number;
  sort: TableSort | null;
  /** The status tab shown, or `null` on a list without tabs. */
  tab: string | null;
  filters: F & TableFilters;
}

/**
 * The app's router, in the two things a list needs. React Router:
 *
 * ```ts
 * const { search } = useLocation();
 * const navigate = useNavigate();
 * const router = { search, replace: (search: string) => navigate({ search }, { replace: true, preventScrollReset: true }) };
 * ```
 *
 * Next.js: `search: useSearchParams().toString()`, and in `replace` `router.replace(pathname + search, { scroll: false })`.
 */
export interface TableQueryRouter {
  /** The current search string, from the router's own hook, so the page renders again when it changes. */
  search: string;
  /** Put this search string (`"?page=2"`, or `""`) in the address bar without a new history entry. */
  replace: (search: string) => void;
}

export interface TableQueryOptions {
  /** `"url"` keeps the state in the URL's search parameters (`history.replaceState`); `"none"` keeps it in memory only. */
  sync: "url" | "none";
  /** Pass the app's router when links and Back go through it. Without it a link to `?q=kim` changes the address and not the list. */
  router?: TableQueryRouter;
  /** Put before every parameter name, for a second list on the same page: `prefix: "log."` gives `log.page=2`. */
  prefix?: string;
  /**
   * The search string to start from instead of `location.search`, for a page rendered on the server: pass the
   * request's, so the first render on the client matches the server's.
   */
  search?: string;
  /** Values read from the URL outside these lists fall back to the default, so an edited link cannot ask for 100,000 rows. */
  allowed?: { pageSizes?: number[]; tabs?: string[]; sortKeys?: string[] };
}

type Update<T> = T | ((previous: T) => T);

export interface TableQuery<F extends TableFilters = TableFilters> {
  state: TableQueryState<F>;
  setPage: (page: number) => void;
  /** Also goes back to page 1. */
  setPageSize: (pageSize: number) => void;
  /** Also goes back to page 1. */
  setSort: (sort: TableSort | null) => void;
  /** Also goes back to page 1; the filters stay. */
  setTab: (tab: string | null) => void;
  /** Replaces every filter and goes back to page 1. A search panel's Reset passes the defaults: `setFilters(defaults.filters)`. */
  setFilters: (filters: Update<F & TableFilters>) => void;
  /** Everything back to the defaults: page, size, sort, tab and filters. */
  reset: () => void;
}

const RESERVED = ["page", "pageSize", "sort", "tab"] as const;

const isEmpty = (value: TableFilterValue) => value === undefined || value === "" || (Array.isArray(value) && value.length === 0);

function sameFilter(a: TableFilterValue, b: TableFilterValue): boolean {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b);
  if (Array.isArray(a) || Array.isArray(b)) {
    const x = Array.isArray(a) ? a : [a as string];
    const y = Array.isArray(b) ? b : [b as string];
    return x.length === y.length && x.every((v, i) => v === y[i]);
  }
  return a === b;
}

const sameSort = (a: TableSort | null, b: TableSort | null) => (a === null || b === null ? a === b : a.key === b.key && a.direction === b.direction);

function positiveInt(text: string | null): number | undefined {
  if (text === null || !/^\d+$/.test(text)) return undefined;
  const n = Number(text);
  return n >= 1 && Number.isSafeInteger(n) ? n : undefined;
}

/**
 * Read a list's state from a search string (`?page=2&sort=-createdAt`), falling back to `defaults` for
 * anything missing or out of range. Use it on the server too, with the request's search parameters.
 */
export function parseTableQuery<F extends TableFilters>(
  search: string | URLSearchParams,
  defaults: TableQueryState<F>,
  options: Pick<TableQueryOptions, "prefix" | "allowed"> = {},
): TableQueryState<F> {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const prefix = options.prefix ?? "";
  const allowed = options.allowed ?? {};
  const name = (key: string) => prefix + key;

  const page = positiveInt(params.get(name("page"))) ?? defaults.page;
  let pageSize = positiveInt(params.get(name("pageSize"))) ?? defaults.pageSize;
  if (allowed.pageSizes && !allowed.pageSizes.includes(pageSize)) pageSize = defaults.pageSize;

  let sort = defaults.sort;
  const sortText = params.get(name("sort"));
  if (sortText === "") sort = null;
  else if (sortText !== null) {
    const desc = sortText.startsWith("-");
    const key = desc ? sortText.slice(1) : sortText;
    if (key && (!allowed.sortKeys || allowed.sortKeys.includes(key))) sort = { key, direction: desc ? "desc" : "asc" };
  }

  let tab = defaults.tab;
  const tabText = params.get(name("tab"));
  if (tabText === "") tab = null;
  else if (tabText !== null && (!allowed.tabs || allowed.tabs.includes(tabText))) tab = tabText;

  const filters: TableFilters = { ...defaults.filters };
  // The filters read: those declared in the defaults; with none declared, every parameter the list does not reserve.
  const declared = Object.keys(defaults.filters);
  const keys = declared.length
    ? declared
    : [...new Set([...params.keys()].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)))].filter(
        (k) => !(RESERVED as readonly string[]).includes(k),
      );
  for (const key of keys) {
    const values = params.getAll(name(key));
    if (values.length === 0) continue;
    const asList = declared.length ? Array.isArray(defaults.filters[key]) : values.length > 1;
    if (asList) filters[key] = values.filter((v) => v !== "");
    else filters[key] = values[0] === "" ? undefined : values[0];
  }

  return { page, pageSize, sort, tab, filters: filters as F & TableFilters };
}

/** The parameters for a state, only where it differs from the defaults. An empty value means "none" where the default has one. */
export function serializeTableQuery<F extends TableFilters>(
  state: TableQueryState<F>,
  defaults: TableQueryState<F>,
  options: Pick<TableQueryOptions, "prefix"> = {},
): URLSearchParams {
  const prefix = options.prefix ?? "";
  const out = new URLSearchParams();
  if (state.page !== defaults.page) out.set(prefix + "page", String(state.page));
  if (state.pageSize !== defaults.pageSize) out.set(prefix + "pageSize", String(state.pageSize));
  if (!sameSort(state.sort, defaults.sort)) out.set(prefix + "sort", state.sort ? `${state.sort.direction === "desc" ? "-" : ""}${state.sort.key}` : "");
  if (state.tab !== defaults.tab) out.set(prefix + "tab", state.tab ?? "");
  const keys = new Set([...Object.keys(defaults.filters), ...Object.keys(state.filters)]);
  for (const key of keys) {
    if ((RESERVED as readonly string[]).includes(key)) continue;
    const value = state.filters[key];
    if (sameFilter(value, defaults.filters[key])) continue;
    if (isEmpty(value)) out.append(prefix + key, "");
    else for (const v of Array.isArray(value) ? value : [value as string]) out.append(prefix + key, v);
  }
  return out;
}

/** `current` with the list's own parameters replaced by `state`'s, and every other parameter kept in place. */
export function mergeTableQuery<F extends TableFilters>(
  current: string,
  state: TableQueryState<F>,
  defaults: TableQueryState<F>,
  options: Pick<TableQueryOptions, "prefix"> = {},
): string {
  const prefix = options.prefix ?? "";
  const params = new URLSearchParams(current);
  const declared = new Set([...Object.keys(defaults.filters), ...Object.keys(state.filters)]);
  const anyFilter = Object.keys(defaults.filters).length === 0;
  for (const key of [...new Set(params.keys())]) {
    if (!key.startsWith(prefix)) continue;
    const bare = key.slice(prefix.length);
    if ((RESERVED as readonly string[]).includes(bare) || declared.has(bare) || anyFilter) params.delete(key);
  }
  for (const [key, value] of serializeTableQuery(state, defaults, options)) params.append(key, value);
  const text = params.toString();
  return text ? `?${text}` : "";
}

const hasWindow = () => typeof window !== "undefined" && typeof window.location !== "undefined";

/** One spelling for a search string: routers differ in the `?` and in what they escape. */
const canonical = (search: string) => new URLSearchParams(search).toString();

/**
 * A list page's state, kept in the URL with `sync: "url"`.
 *
 * ```ts
 * const q = useTableQuery({ page: 1, pageSize: 20, sort: null, tab: "requested", filters: { from: undefined, ids: [] } }, { sync: "url" });
 * const { data, isFetching } = useOrders(q.state); // your own loader
 * ```
 *
 * Declare every filter in `defaults.filters` (an array for a list, like `ids: []`) so it is read back from the
 * URL with the right type and other parameters are left alone. With `filters: {}` every parameter the list does
 * not reserve is read as a filter. Filters are typed `TableFilters` unless you name their type:
 * `useTableQuery<{ from?: string; ids: string[] }>(…)`.
 */
export function useTableQuery<F extends TableFilters = TableFilters>(defaults: TableQueryState<NoInfer<F>>, options: TableQueryOptions): TableQuery<F> {
  // The first render's defaults and options are the ones used: an object literal is new on every render.
  const [initial] = React.useState({ defaults, options });
  const url = initial.options.sync === "url";
  const read = React.useCallback(
    (search: string) => parseTableQuery(search, initial.defaults, initial.options),
    [initial],
  );
  const [state, setState] = React.useState<TableQueryState<F>>(() => {
    if (!url) return initial.defaults;
    const search = initial.options.search ?? initial.options.router?.search ?? (hasWindow() ? window.location.search : undefined);
    return search === undefined ? initial.defaults : read(search);
  });

  const router = React.useRef(options.router);
  React.useLayoutEffect(() => {
    router.current = options.router;
  });
  // What this list wrote and the router has not shown yet: the router may answer late, after another change.
  const written = React.useRef<string[]>([]);

  // Write after every change. replaceState: a filter change is not a new page in the history.
  React.useEffect(() => {
    if (!url || !hasWindow()) return;
    if (router.current) {
      const from = router.current.search;
      const search = mergeTableQuery(from, state, initial.defaults, initial.options);
      if (canonical(search) === canonical(from)) return;
      written.current.push(canonical(search));
      router.current.replace(search);
      return;
    }
    const search = mergeTableQuery(window.location.search, state, initial.defaults, initial.options);
    if (search === window.location.search) return;
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search}${window.location.hash}`);
  }, [url, state, initial]);

  // Back and forward between entries the app pushed: read the URL again.
  React.useEffect(() => {
    if (!url || !hasWindow() || router.current) return;
    const onPop = () => setState(read(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [url, read]);

  // The router moved: a link, Back, or this list's own write coming back.
  const routed = url ? options.router?.search : undefined;
  const lastRouted = React.useRef(routed);
  React.useEffect(() => {
    if (routed === undefined || routed === lastRouted.current) return;
    lastRouted.current = routed;
    const own = written.current.indexOf(canonical(routed));
    if (own >= 0) {
      written.current.splice(0, own + 1);
      return;
    }
    written.current = [];
    const key = (s: TableQueryState<F>) => serializeTableQuery(s, initial.defaults, initial.options).toString();
    const next = read(routed);
    setState((s) => (key(s) === key(next) ? s : next));
  }, [routed, read, initial]);

  const setPage = React.useCallback((page: number) => setState((s) => ({ ...s, page: Math.max(1, Math.floor(page)) })), []);
  const setPageSize = React.useCallback((pageSize: number) => setState((s) => ({ ...s, pageSize, page: 1 })), []);
  const setSort = React.useCallback((sort: TableSort | null) => setState((s) => ({ ...s, sort, page: 1 })), []);
  const setTab = React.useCallback((tab: string | null) => setState((s) => ({ ...s, tab, page: 1 })), []);
  const setFilters = React.useCallback(
    (filters: Update<F & TableFilters>) => setState((s) => ({ ...s, filters: typeof filters === "function" ? filters(s.filters) : filters, page: 1 })),
    [],
  );
  const reset = React.useCallback(() => setState(initial.defaults), [initial]);

  return { state, setPage, setPageSize, setSort, setTab, setFilters, reset };
}
