import { createElement as h } from "react";

/** Follows the page's language; what is passed in stays as passed. */
export function MembersPage({ name = "Amy", note }: { name?: string; note?: string }) {
  const korean = document.documentElement.lang === "ko";
  return h("main", { style: { padding: 48 } }, h("h1", null, korean ? "멤버" : "Members"), h("p", null, name), h("p", null, note));
}
