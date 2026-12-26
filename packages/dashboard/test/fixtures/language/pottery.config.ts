// A product for verify's lang:page condition (page-language.slow.test.ts): one screen follows the page's
// language, the other reads the preview's through sample().
export default {
  system: { source: "../../../../../design-system" },
  styles: { global: "src/global.css" },
  preview: { pages: ["src/pages/**/*.tsx"] },
};
