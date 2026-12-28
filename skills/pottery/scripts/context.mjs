// Read a single brief from stdin. Keep the public CLI response intact for other consumers.
import { readFileSync } from "node:fs";

const info = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
const { schema, pottery, config, skills, rules, copy, components } = info;
if (schema !== 1 || !info.brief) {
  // Never silently discard fields from an unfamiliar schema.
  console.log(JSON.stringify(info));
} else {
  const installed = new Set(components.installed.map(item => item.name));
  const attention = item => item.outdated || item.modified?.length || item.missing?.length;
  console.log(JSON.stringify({
    schema, pottery, config, copy,
    skills: skills?.filter(attention),
    rules: { verify: rules.verify, verification: rules.verification, rawHtml: rules.rawHtml },
    components: {
      installed: [...installed],
      attention: components.installed.filter(attention),
      availableToAdd: components.available.map(item => item.name).filter(name => !installed.has(name)),
    },
  }));
}
