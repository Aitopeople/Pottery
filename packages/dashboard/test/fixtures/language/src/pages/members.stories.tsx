import { createElement as h } from "react";
import { sample as words, sampleLocale } from "../lib/sample";
import { MembersPage } from "./members";

export default { title: "Pages/Members", component: MembersPage };

export const Default = { render: () => h(MembersPage, { name: words({ en: "Amy Kim", ko: "김민지" }), note: sampleLocale() === "ko" ? "휴가 중" : "On leave" }) };
