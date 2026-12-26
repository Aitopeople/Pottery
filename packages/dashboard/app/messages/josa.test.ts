import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ko as components } from "./components.ts";
import { ko as drift } from "./drift.ts";
import { ko as inspect } from "./inspect.ts";

const text = (nodes: ReactNode[]) => renderToStaticMarkup(h("p", null, ...nodes)).replace(/<[^>]+>/g, "");
const code = (...children: ReactNode[]) => h("code", null, ...children);

describe("Korean particles after a value", () => {
  it("follow the value, also when it is drawn as an element", () => {
    expect(text(drift.confirmReplace(code("src/a.tsx", ":", 3), code("Button"), code("p-md")))).toBe("src/a.tsx:3의 Button을 p-md로 바꾼다.");
    expect(text(drift.confirmReplace("a", code("bg-card"), code("bg-main")))).toBe("a의 bg-card를 bg-main으로 바꾼다.");
    expect(text(drift.confirmRemove("a", code("w-60")))).toBe("a의 w-60을 삭제한다.");
    expect(text(drift.confirmValueChange(h("strong", null, "16px", " → ", 13)))).toBe("화면 값이 16px → 13으로 바뀐다. 미리보기에서 확인한 뒤 Apply한다.");
  });

  it("follow a plain name", () => {
    expect([inspect.removeFromSourceOf("label"), inspect.removeFromSourceOf("size")]).toEqual(["label을 소스에서 지워 기본값으로", "size를 소스에서 지워 기본값으로"]);
    expect([inspect.replaceWith("p-md"), inspect.replaceWith("bg-main")]).toEqual(["p-md로 바꾸기", "bg-main으로 바꾸기"]);
    expect([components.pin("16"), components.pin("12")]).toEqual(["16으로 고정", "12로 고정"]);
  });
});
