// Builds the fixtures from this checkout's own sources, without an installed product, in the layout
// measure.mjs reads. Build once before a change and once after, then compare the two folders.
// Every fixture shares one stylesheet scan, so compare its JavaScript here and use build.mjs for CSS size.
// Usage: node design-system/scripts/performance/source.mjs <fresh output folder> [fixture names]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sizes } from "./build.mjs";
import { fixtures, tableEntries } from "./fixtures.mjs";

const system = fileURLToPath(new URL("../..", import.meta.url));
const repo = join(system, "..");
const slash = path => path.replaceAll("\\", "/");
const hash = v => createHash("sha256").update(v).digest("hex");

async function main([output, ...only]) {
  if (!output || existsSync(output)) throw Error("Pass a fresh output folder");
  // Explicit opt-in keeps these builds out of routine development checks.
  if (only.some(name => name.startsWith("chart-"))) {
    const entry = (imports, body) => `import { createRoot } from "react-dom/client";
import "./global.css";
${imports}
createRoot(document.getElementById("root")).render(${body});`;
    const rows = '[{id:"a",v:6},{id:"b",v:3}]';
    const bars = 'import { BarChart, Bar } from "recharts";import {ChartContainer} from "@/components/ui/chart"';
    fixtures["chart-empty"] = entry("", "<span>June</span>");
    fixtures["chart-native"] = entry('import { BarChart, Bar, ResponsiveContainer } from "recharts"', `<ResponsiveContainer width="100%" height={240}><BarChart data={${rows}}><Bar dataKey="v"/></BarChart></ResponsiveContainer>`);
    fixtures["chart-parts"] = entry('import {chartPercent} from "@/components/ui/chart-parts"', '<span>{chartPercent([2,3])[0]}</span>');
    fixtures["chart-tooltip"] = entry('import {ChartTooltip} from "@/components/ui/chart-tooltip"', '<ChartTooltip active resolve={()=>({ name:"Orders",items:[{key:"count",label:"Count",value:4}] })}/>');
    fixtures["chart-base"] = entry(bars, `<ChartContainer><BarChart data={${rows}}><Bar dataKey="v"/></BarChart></ChartContainer>`);
    fixtures["chart-cursor"] = entry('import {useChartCursor} from "@/components/ui/chart-cursor";function Cursor(){const c=useChartCursor(["A","B"]);return <input {...c.input} aria-label="Day"/>}', '<Cursor/>');
    fixtures["chart-navigation"] = entry('import {useChartNavigation} from "@/components/ui/chart-navigation";function Keys(){const nav=useChartNavigation(["a","b"]);return ["a","b"].map(k=><button key={k} {...nav.item(k)}>{k}</button>)}', '<Keys/>');
    fixtures["chart-motion"] = entry(bars + ';import {AnimationControllerProvider} from "recharts";import {createChartMotion} from "@/components/ui/chart-motion";const track=createChartMotion(e=>console.log(e.phase))', `<AnimationControllerProvider value={track}><ChartContainer><BarChart data={${rows}}><Bar dataKey="v"/></BarChart></ChartContainer></AnimationControllerProvider>`);
    fixtures["chart-mini"] = entry('import {Sparkline} from "@/components/ui/sparkline"', '<Sparkline values={[3,4,null,7,6]} aria-label="Activity"/>');
    fixtures["chart-mini-interactive"] = entry(`import {Sparkline} from "@/components/ui/sparkline";
import {sparkShape} from "@/components/ui/sparkline-shape";
import {sparkMarks} from "@/components/ui/sparkline-marks";
import {SparkCursor} from "@/components/ui/sparkline-cursor";
const values=[3,4,null,7,6];`, `<SparkCursor values={values} aria-label="Day" format={(i,v)=>String(v)}>
{active=><Sparkline values={values} aria-label="Activity" draw={sparkShape({area:true,curve:"smooth"})} overlay={sparkMarks({active,extrema:true})}/>}
</SparkCursor>`);
    fixtures["chart-legend"] = entry('import {ChartLegend} from "@/components/ui/chart-legend"', '<ChartLegend series={[{key:"v",label:"Visits",color:"blue"}]}/>');
  }
  if (only.includes("--table-modules")) {
    const cases = tableEntries();
    Object.assign(fixtures, cases);
    only = Object.keys(cases);
  }
  const dir = resolve(output);
  const load = (from, name) => import(pathToFileURL(createRequire(join(repo, from, "package.json")).resolve(name)));
  const { build } = await load("tests/consumer", "vite");
  const { default: tailwind } = await load("tests/consumer", "@tailwindcss/vite");
  const { designSystemModules } = await import(pathToFileURL(join(system, "test/modules.ts")));
  const report = {
    node: process.version, vite: createRequire(join(repo, "tests/consumer/package.json"))("vite/package.json").version,
    lock: hash(readFileSync(join(repo, "pnpm-lock.yaml"))), fixtures: {},
  };
  for (const name of only.length ? only : ["table", "board"]) {
    if (!Object.hasOwn(fixtures, name)) throw Error("Unknown fixture " + name);
    const root = join(dir, name);
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, "index.html"), '<!doctype html><html lang="ko"><meta charset="utf-8"><title>Pottery</title><body><div id="root"></div><script type="module" src="./main.tsx"></script>');
    writeFileSync(join(root, "main.tsx"), fixtures[name]);
    writeFileSync(join(root, "global.css"), `@import "${slash(join(repo, "tests/consumer/node_modules/tailwindcss/index.css"))}" source(none);
@import "${slash(join(system, "dist/tokens.css"))}";
@source "${slash(join(system, "components"))}";
@source "./main.tsx";
@layer base { body { @apply bg-surface text-fg font-sans; word-break:keep-all } }`);
    const modules = new Map();
    await build({
      root, base: "./", configFile: false, logLevel: "error", oxc: { jsx: { runtime: "automatic" } },
      build: { manifest: true },
      plugins: [designSystemModules(system), tailwind(), {
        name: "pottery-performance-source", enforce: "pre",
        // The fixture lives outside the design system: resolve its packages from there.
        resolveId(id) {
          if (/^(react|react-dom|recharts)(\/|$)/.test(id)) return this.resolve(id, join(system, "package.json"), { skipSelf: true });
        },
        generateBundle(_, bundle) {
          for (const c of Object.values(bundle)) if (c.type === "chunk") modules.set(c.fileName, c.moduleIds.map(slash));
        },
      }],
    });
    const info = sizes(join(root, "dist"), modules);
    report.fixtures[name] = { ...info, tableModules: [...new Set([...modules.values()].flat()
      .map(path => path.match(/\/(?:components\/table\/(table[^/]*?)\.[jt]sx?|@tanstack\/(react-table|react-virtual|virtual-core|table-core)\/)/))
      .filter(Boolean).map(match => match[1] ?? match[2]))].sort(), source: hash(fixtures[name]) };
    console.log(name, "js", info.js, "css", info.css);
  }
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2));
}

await main(process.argv.slice(2));
