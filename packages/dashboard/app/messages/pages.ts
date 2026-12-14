export const en = {
  title: "Pages",
  example: (name: string) => `Example · ${name}`,
  search: "Search pages",
  inspectHint: "Click a component on the page to edit its props here. Press Esc to deselect.",
  notFound: "No page files found.",
  // Wraps <code> elements: before + dirs + afterDirs + pottery.config.ts + afterConfig + preview.pages + afterKey.
  searchHelp: {
    before: "By default, pages are found among the components exported from ",
    afterDirs: ". If yours live elsewhere, add their paths to ",
    afterConfig: " under ",
    afterKey: ".",
  },
  noMatch: (query: string) => `No pages match “${query}”.`,
  empty: "Pick a page on the left to show it here.",
};

export const ko: typeof en = {
  title: "페이지",
  example: name => `예제 · ${name}`,
  search: "페이지 찾기",
  inspectHint: "페이지에서 컴포넌트를 클릭하면 여기서 props를 바꿀 수 있다. Esc로 선택을 푼다.",
  notFound: "페이지 파일을 찾지 못했다.",
  searchHelp: {
    before: "기본으로 ",
    afterDirs: "에서 export된 컴포넌트를 찾는다. 다른 곳에 있으면 ",
    afterConfig: "의 ",
    afterKey: "에 경로를 적는다.",
  },
  noMatch: (query) => `“${query}”에 맞는 페이지가 없다.`,
  empty: "왼쪽에서 페이지를 고르면 여기에 띄운다.",
};
