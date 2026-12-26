import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { mergeTableQuery, parseTableQuery, serializeTableQuery, useTableQuery, type TableQueryState } from "@/lib/table-query";

type Filters = { from?: string; to?: string; ids: string[]; status?: string };

const defaults: TableQueryState<Filters> = {
  page: 1,
  pageSize: 20,
  sort: { key: "requestedAt", direction: "desc" },
  tab: "requested",
  filters: { from: undefined, to: undefined, ids: [], status: undefined },
};

const goTo = (search: string) => window.history.replaceState(null, "", `/returns${search}`);

describe("parseTableQuery", () => {
  it("gives the defaults for an empty search", () => {
    expect(parseTableQuery("", defaults)).toEqual(defaults);
  });

  it("reads page, size, sort, tab and declared filters, lists as lists", () => {
    const state = parseTableQuery("?page=3&pageSize=50&sort=customer&tab=collecting&from=2026-12-01&ids=R-1&ids=R-2&utm_source=mail", defaults);
    expect(state).toEqual({
      page: 3,
      pageSize: 50,
      sort: { key: "customer", direction: "asc" },
      tab: "collecting",
      filters: { from: "2026-12-01", to: undefined, ids: ["R-1", "R-2"], status: undefined },
    });
  });

  it("reads a minus before the sort key as descending, and one value of a list filter as a list", () => {
    const state = parseTableQuery("sort=-total&ids=R-9", defaults);
    expect(state.sort).toEqual({ key: "total", direction: "desc" });
    expect(state.filters.ids).toEqual(["R-9"]);
  });

  it("reads an empty parameter as none where the default has something", () => {
    const state = parseTableQuery("?sort=&tab=", defaults);
    expect(state.sort).toBeNull();
    expect(state.tab).toBeNull();
  });

  it("falls back to the default for a page or size that is not a positive whole number", () => {
    for (const search of ["page=0", "page=-2", "page=1.5", "page=two", "pageSize=0", "pageSize=1e3"]) {
      const state = parseTableQuery(search, defaults);
      expect([state.page, state.pageSize]).toEqual([1, 20]);
    }
  });

  it("falls back to the default for values outside the allowed lists", () => {
    const allowed = { pageSizes: [20, 50, 100], tabs: ["requested", "collecting", "done"], sortKeys: ["requestedAt", "total"] };
    const state = parseTableQuery("pageSize=100000&tab=secret&sort=-password", defaults, { allowed });
    expect(state.pageSize).toBe(20);
    expect(state.tab).toBe("requested");
    expect(state.sort).toEqual(defaults.sort);
    expect(parseTableQuery("pageSize=50&tab=done&sort=total", defaults, { allowed })).toMatchObject({ pageSize: 50, tab: "done", sort: { key: "total", direction: "asc" } });
  });

  it("reads every parameter it does not reserve as a filter when none are declared", () => {
    const loose: TableQueryState = { page: 1, pageSize: 20, sort: null, tab: null, filters: {} };
    expect(parseTableQuery("?page=2&q=coat&ids=A&ids=B", loose).filters).toEqual({ q: "coat", ids: ["A", "B"] });
  });

  it("reads only its own parameters with a prefix", () => {
    const state = parseTableQuery("page=4&log.page=2&log.ids=L-1", defaults, { prefix: "log." });
    expect(state.page).toBe(2);
    expect(state.filters.ids).toEqual(["L-1"]);
  });
});

describe("serializeTableQuery", () => {
  it("writes nothing for the defaults", () => {
    expect(serializeTableQuery(defaults, defaults).toString()).toBe("");
  });

  it("writes only what differs, lists as repeated parameters and descending with a minus", () => {
    const state = { ...defaults, page: 2, sort: { key: "total", direction: "asc" as const }, filters: { ...defaults.filters, ids: ["R-1", "R-2"], from: "2026-12-01" } };
    expect(serializeTableQuery(state, defaults).toString()).toBe("page=2&sort=total&from=2026-12-01&ids=R-1&ids=R-2");
    expect(serializeTableQuery({ ...defaults, sort: { key: "total", direction: "desc" } }, defaults).toString()).toBe("sort=-total");
  });

  it("writes an empty parameter for none where the default has something, and reads it back", () => {
    const withDefaults: TableQueryState<Filters> = { ...defaults, filters: { ...defaults.filters, from: "2026-11-09", ids: ["R-1"] } };
    const cleared: TableQueryState<Filters> = { ...withDefaults, sort: null, tab: null, filters: { ...withDefaults.filters, from: undefined, ids: [] } };
    const search = serializeTableQuery(cleared, withDefaults).toString();
    expect(search).toBe("sort=&tab=&from=&ids=");
    expect(parseTableQuery(search, withDefaults)).toEqual(cleared);
  });

  it("round-trips through parse", () => {
    const state: TableQueryState<Filters> = { page: 7, pageSize: 100, sort: null, tab: "done", filters: { from: "2026-12-01", to: "2026-12-07", ids: ["R-1", "R 2", "반품-3"], status: "a,b" } };
    expect(parseTableQuery(serializeTableQuery(state, defaults).toString(), defaults)).toEqual(state);
  });
});

describe("mergeTableQuery", () => {
  it("keeps parameters the list does not own, in place", () => {
    const state = { ...defaults, page: 2 };
    expect(mergeTableQuery("?utm_source=mail&page=5&ids=OLD", state, defaults)).toBe("?utm_source=mail&page=2");
  });

  it("gives an empty string when nothing is left", () => {
    expect(mergeTableQuery("?page=3", defaults, defaults)).toBe("");
  });
});

describe("useTableQuery", () => {
  beforeEach(() => goTo(""));
  afterEach(() => goTo(""));

  it("starts from the URL and writes changes back with replaceState", () => {
    goTo("?tab=collecting&page=2&keep=1");
    const before = window.history.length;
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "url" }));
    expect(result.current.state).toMatchObject({ tab: "collecting", page: 2 });

    act(() => result.current.setPage(3));
    // Its own parameters go after the others, which keep their order.
    expect(window.location.search).toBe("?keep=1&page=3&tab=collecting");
    expect(window.history.length).toBe(before);
  });

  it("goes back to page 1 when the size, sort, tab or filters change", () => {
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "url" }));
    const steps = [
      () => result.current.setPageSize(50),
      () => result.current.setSort({ key: "total", direction: "asc" }),
      () => result.current.setTab("done"),
      () => result.current.setFilters((f) => ({ ...f, ids: ["R-1"] })),
    ];
    for (const step of steps) {
      act(() => result.current.setPage(4));
      expect(result.current.state.page).toBe(4);
      act(step);
      expect(result.current.state.page).toBe(1);
    }
    expect(result.current.state).toEqual({ page: 1, pageSize: 50, sort: { key: "total", direction: "asc" }, tab: "done", filters: { ...defaults.filters, ids: ["R-1"] } });
    expect(window.location.search).toBe("?pageSize=50&sort=total&tab=done&ids=R-1");
  });

  it("replaces every filter with setFilters and returns to the defaults with reset", () => {
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "url" }));
    act(() => result.current.setFilters({ from: "2026-12-01", to: "2026-12-07", ids: ["R-1", "R-2"] }));
    expect(result.current.state.filters).toEqual({ from: "2026-12-01", to: "2026-12-07", ids: ["R-1", "R-2"] });
    expect(window.location.search).toBe("?from=2026-12-01&to=2026-12-07&ids=R-1&ids=R-2");
    act(() => result.current.reset());
    expect(result.current.state).toEqual(defaults);
    expect(window.location.search).toBe("");
  });

  it("reads the URL again on back and forward", () => {
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "url" }));
    act(() => {
      goTo("?page=9&tab=done");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.state).toMatchObject({ page: 9, tab: "done" });
  });

  it("starts from the given search instead of the URL, for a page rendered on the server", () => {
    goTo("?page=5");
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "url", search: "?page=2" }));
    expect(result.current.state.page).toBe(2);
  });

  it("leaves the URL alone with sync none", () => {
    goTo("?page=5");
    const { result } = renderHook(() => useTableQuery<Filters>(defaults, { sync: "none" }));
    expect(result.current.state.page).toBe(1);
    act(() => result.current.setTab("done"));
    expect(result.current.state.tab).toBe("done");
    expect(window.location.search).toBe("?page=5");
  });

  it("keeps the defaults of the first render when the page passes a new object each time", () => {
    const { result, rerender } = renderHook(({ size }) => useTableQuery<Filters>({ ...defaults, pageSize: size }, { sync: "none" }), { initialProps: { size: 20 } });
    rerender({ size: 99 });
    act(() => result.current.reset());
    expect(result.current.state.pageSize).toBe(20);
  });

  it("accepts the contract's loose form, with filters typed as text or lists", () => {
    const { result } = renderHook(() => useTableQuery({ page: 1, pageSize: 20, sort: null, tab: "requested", filters: {} }, { sync: "url" }));
    act(() => result.current.setFilters({ from: "2026-12-01", to: "2026-12-07", ids: ["A", "B"] }));
    expect(window.location.search).toBe("?from=2026-12-01&to=2026-12-07&ids=A&ids=B");
  });
});

describe("useTableQuery with the app's router", () => {
  /** A client-side router: it keeps its own copy of the address, and answers a tick later when told to. */
  function setup(first: string, late = false) {
    const goes: string[] = [];
    const pending: (() => void)[] = [];
    const view = renderHook(() => {
      const [search, setSearch] = useState(first);
      const go = (next: string) => {
        goes.push(next);
        if (late) pending.push(() => setSearch(next));
        else setSearch(next);
      };
      return { q: useTableQuery<Filters>(defaults, { sync: "url", router: { search, replace: go } }), search, link: setSearch };
    });
    return { ...view, goes, settle: () => act(() => pending.splice(0).forEach((run) => run())) };
  }

  it("shows the list a link points at, and keeps the link's own parameters when the page turns", () => {
    const { result } = setup("?utm=mail");
    act(() => result.current.link("?utm=mail&ids=R-1"));
    expect(result.current.q.state.filters.ids).toEqual(["R-1"]);
    act(() => result.current.q.setPage(2));
    expect(result.current.search).toBe("?utm=mail&page=2&ids=R-1");
    act(() => result.current.link("?utm=mail"));
    expect(result.current.q.state).toEqual(defaults);
  });

  it("writes through the router only, once per change, and not at all for a change that came from it", () => {
    goTo("?other=1");
    const { result, goes } = setup("");
    act(() => result.current.link("?tab=done"));
    expect(goes).toEqual([]);
    act(() => result.current.q.setPage(3));
    expect(goes).toEqual(["?page=3&tab=done"]);
    expect(window.location.search).toBe("?other=1");
  });

  it("does not go back to an older state when the router answers late", () => {
    const { result, settle } = setup("", true);
    act(() => result.current.q.setPage(2));
    act(() => result.current.q.setPage(3));
    settle();
    expect(result.current.q.state.page).toBe(3);
    expect(result.current.search).toBe("?page=3");
  });
});
