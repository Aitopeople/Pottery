import { walk, type Node } from "../registry/analysis.js";

export type ReadClass = (source: string, name: string) => string | undefined;

function literal(node?: Node): string | undefined {
  while (node && ["TSAsExpression", "TSSatisfiesExpression", "ParenthesizedExpression"].includes(node.type)) node = node.expression;
  if (node?.type === "StringLiteral") return node.value;
  if (node?.type === "TemplateLiteral" && !node.expressions.length) return node.quasis[0]?.value.cooked ?? undefined;
}

/** Direct exported const declarations only. Never evaluate a module or follow another import. */
export function exportedStrings(program: Node): Map<string, string> {
  const values = new Map<string, string>();
  for (const statement of program.body) {
    if (statement.type !== "ExportNamedDeclaration") continue;
    const decl = statement.declaration;
    if (decl?.type !== "VariableDeclaration" || decl.kind !== "const") continue;
    for (const item of decl.declarations) {
      const value = literal(item.init);
      if (item.id.type === "Identifier" && value !== undefined) values.set(item.id.name, value);
    }
  }
  return values;
}

// A repeated binding anywhere in the file is conservatively ambiguous. Missing a safe substitution
// costs a review. Substituting the wrong value could hide a real violation in a shadowing scope.
function repeatedBindings(program: Node): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  function bind(id?: Node) {
    if (!id) return;
    switch (id.type) {
      case "Identifier":
        if (seen.has(id.name)) repeated.add(id.name);
        seen.add(id.name);
        break;
      case "ArrayPattern": id.elements.forEach(bind); break;
      case "ObjectPattern":
        for (const prop of id.properties) bind(prop.type === "RestElement" ? prop.argument : prop.value);
        break;
      case "AssignmentPattern": bind(id.left); break;
      case "RestElement": bind(id.argument); break;
      case "TSParameterProperty": bind(id.parameter); break;
    }
  }
  walk(program, node => {
    if (node.id?.type) bind(node.id);
    if (node.type === "CatchClause") bind(node.param);
    if (node.type.startsWith("Import") && node.local) bind(node.local);
    if (Array.isArray(node.params)) node.params.forEach(bind);
  });
  return repeated;
}

export function classLiterals(program: Node, read?: ReadClass) {
  const strings = new Map<string, () => string | undefined>();
  for (const stmt of program.body) {
    if (read && stmt.type === "ImportDeclaration" && stmt.importKind !== "type" && /^\.\.?\//.test(stmt.source.value)) {
      for (const spec of stmt.specifiers) {
        if (spec.type === "ImportSpecifier" && spec.importKind !== "type" && spec.imported.type === "Identifier") {
          strings.set(spec.local.name, () => read(stmt.source.value, spec.imported.name));
        }
      }
    }
    const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
    if (decl?.type !== "VariableDeclaration" || decl.kind !== "const") continue;
    for (const item of decl.declarations) {
      const value = literal(item.init);
      if (item.id.type === "Identifier" && value !== undefined) strings.set(item.id.name, () => value);
    }
  }
  let repeated: Set<string> | undefined;
  const unique = (name: string) => !(repeated ??= repeatedBindings(program)).has(name);
  return {
    unique,
    value(name: string) {
      const lookup = strings.get(name);
      return lookup && unique(name) ? lookup() : undefined;
    },
  };
}
