import { describe, expect, it } from "vitest";
import { withLocale } from "../i18n/index.js";
import { readJsxElement, setJsxProps, setStoryArgs, SourceEditError } from "./jsx.js";

describe("inspect: sources that are broken or unusual", () => {
  it("keeps out-of-range numeric entities as written instead of throwing", () => {
    const code = `export const A = () => <Button>a &#x110000; b &#xD800; &#x41;</Button>;\n`;
    const info = readJsxElement(code, 1, 24)!;
    expect(info.attributes.find((a) => a.name === "children")).toMatchObject({ kind: "literal", value: "a &#x110000; b &#xD800; A" });
  });

  it("turns a parse failure into a SourceEditError the dashboard answers with 409", () => {
    const broken = `export const A = () => <Button variant="a">\n`;
    expect(() => readJsxElement(broken, 1, 24)).toThrow(SourceEditError);
    expect(() => setJsxProps(broken, 1, 24, "Button", { variant: "b" })).toThrow(SourceEditError);
  });

  it("refuses to write into a file Babel only recovered from", () => {
    // A duplicate declaration is recoverable: reading works, splicing offsets into it is refused.
    const recovered = `let a = 1;\nlet a = 2;\nexport const A = () => <Button variant="a" />;\n`;
    expect(readJsxElement(recovered, 3, 24)?.name).toBe("Button");
    expect(() => withLocale("ko", () => setJsxProps(recovered, 3, 24, "Button", { variant: "b" }))).toThrow(/구문 오류/);
    expect(() => withLocale("en", () => setJsxProps(recovered, 3, 24, "Button", { variant: "b" }))).toThrow(/syntax error/);
    expect(() => setStoryArgs(`let a = 1;\nlet a = 2;\nexport const Default = { args: { x: 1 } };\n`, "Default", { x: 2 })).toThrow(SourceEditError);
  });
});
