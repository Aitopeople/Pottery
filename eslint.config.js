// React's official rules over the code `pottery add` copies into products. Types are checked by `pnpm typecheck`.
import babelParser from "@babel/eslint-parser";
import reactHooks from "eslint-plugin-react-hooks";

// typescript-eslint needs the JavaScript API that TypeScript 7 no longer ships.
const typescript = (...plugins) => ({
  parser: babelParser,
  parserOptions: { requireConfigFile: false, babelOptions: { babelrc: false, configFile: false, parserOpts: { plugins: ["typescript", ...plugins] } } },
});

export default [
  { ignores: ["*", "!design-system", "design-system/*", "!design-system/{components,effects,recipes,templates}", "**/*.{test,stories}.{ts,tsx}"] },
  { files: ["**/*.ts"], languageOptions: typescript() },
  { files: ["**/*.tsx"], languageOptions: typescript("jsx") },
  {
    files: ["**/*.{ts,tsx}"],
    linterOptions: { reportUnusedDisableDirectives: "error" },
    ...reactHooks.configs.flat.recommended,
  },
];
