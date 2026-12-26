import { describe, expect, it } from "vitest";
import { josa } from "./josa.js";

const object = (words: (string | number)[]) => words.map((w) => josa(w, "을/를"));

describe("josa", () => {
  it("picks the particle by the final consonant", () => {
    expect(object(["사과", "귤", "(배송)", '"주문"'])).toEqual(["사과를", "귤을", "(배송)을", '"주문"을']);
    expect(josa("서울", "으로/로")).toBe("서울로");
    expect(josa("부산", "으로/로")).toBe("부산으로");
  });

  it("reads digits and acronyms one at a time", () => {
    expect(object([4100, 2, "URL", "PR", "API", "CSS"])).toEqual(["4100을", "2를", "URL을", "PR을", "API를", "CSS를"]);
  });

  it("reads Latin words the way they are said, not by their last letter", () => {
    const withFinal = ["Slack", "GitHub", "Facebook", "Notion", "Excel", "Google", "Chrome", "Zoom", "Git", "app", "Mac", "billing", "sm", "theme.json"];
    expect(object(withFinal)).toEqual(withFinal.map((w) => `${w}을`));
    const without = ["Docker", "server", "calendar", "link", "network", "root", "break", "help", "chart", "log", "Vite", "select", "page.tsx", "drift.ts"];
    expect(object(without)).toEqual(without.map((w) => `${w}를`));
    expect(josa("Slack", "으로/로")).toBe("Slack으로");
    expect(josa("Google", "으로/로")).toBe("Google로");
  });

  it("looks past the brackets of a tag or a call", () => {
    expect(josa("<Button>", "은/는")).toBe("<Button>은");
    expect(josa("<Slider>", "은/는")).toBe("<Slider>는");
    expect(josa("toLocaleString()", "은/는")).toBe("toLocaleString()은");
  });
});
