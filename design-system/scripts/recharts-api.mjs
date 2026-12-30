// Opt-in upgrade audit. Never import this inventory in a chart or the dashboard.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";

const require = createRequire(new URL("../../tests/consumer/package.json", import.meta.url));
const root = dirname(require.resolve("recharts/package.json"));
const { version, types } = require("recharts/package.json");
const read = file => readFileSync(file, "utf8").replaceAll("\r", "");
const index = join(root, types);
const plan = read(new URL("../../docs/plans/recharts-integration.ko.md", import.meta.url));
const scope = plan.split("## 부록")[1].split("## 대조 자료")[0];
const routes = Object.fromEntries(scope.split("\n").filter(l => l.startsWith("| ")).flatMap(l =>
  [...l.matchAll(/\x60(\w+)\x60/g)].map(([, key]) => [key, l.split("|")[1].trim()])));
const runtime = Object.keys(require("recharts")).sort();
const declarations = {};
const typeExports = [];
const origins = {};
const deprecated = new Set();
for (const [, kind, names, path] of read(index).matchAll(/export (type )?\{([^}]+)\} from ['"]([^'"]+)['"]/g)) {
  const symbols = names.split(",").map(s => s.trim().split(/\s+as\s+/).at(-1)).filter(Boolean);
  if (kind) typeExports.push(...symbols);
  for (const name of symbols) origins[name] = path;
  const source = read(join(dirname(index), path + ".d.ts"));
  // Only consider a declaration's own JSDoc, not deprecated members or imports.
  for (const [, doc, id] of source.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+(?:declare\s+)?(?:function|const|class|type|interface)\s+(\w+)/g)) {
    if (!/@deprecated\b/.test(doc)) continue;
    for (const spec of names.split(",")) {
      const [local, alias = local] = spec.trim().split(/\s+as\s+/);
      if (local === id) deprecated.add(alias);
    }
  }
  declarations[path] = {
    digest: createHash("sha256").update(source).digest("hex").slice(0, 16),
    // Candidate members in the declaring module. Inherited props need consumer type checks.
    members: [...new Set([...source.matchAll(/^ {4}(\w+)\??:/gm)].map(m => m[1]))].sort(),
  };
}
const missing = runtime.filter(k => !routes[k]);
const removed = Object.keys(routes).filter(k => !runtime.includes(k));
const previous = process.argv[2] && JSON.parse(read(process.argv[2]));
const changed = previous && [...new Set([...Object.keys(declarations), ...Object.keys(previous.declarations)])]
  .filter(k => declarations[k]?.digest !== previous.declarations[k]?.digest);
const typeChanges = previous && {
  added: typeExports.filter(k => !previous.typeExports.includes(k)),
  removed: previous.typeExports.filter(k => !typeExports.includes(k)),
};
const coverage = Object.fromEntries(runtime.map(name => {
  const group = routes[name];
  const path = !group ? "unclassified" : deprecated.has(name) ? "deprecated"
    : group.startsWith("고급 확장") ? "consumer" : "direct";
  // This audit detects API drift. Browser assertions, not a matching name, establish behavior.
  const check = group?.startsWith("차트 (") ? "installed.slow.test.ts#renders all twelve Recharts families" :
    name === "ResponsiveContainer" ? "chart-native.test.tsx" : undefined;
  return [name, { path, check, declaration: origins[name] }];
}));
const statusDrift = runtime.filter(k => routes[k] && routes[k].startsWith("사용 중단") !== deprecated.has(k));
console.log(JSON.stringify({
  deprecated: [...deprecated].sort(), statusDrift,
  version, runtime, typeExports: typeExports.sort(), routes, coverage, missing, removed, changed, typeChanges, declarations,
}, null, 2));
if (statusDrift.length || missing.length || removed.length || !typeExports.length) process.exitCode = 1;
