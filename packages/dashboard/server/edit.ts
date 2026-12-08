/**
 * One line with `from` replaced by `to`, the occurrence at or after `column` (1-based) preferred.
 * Undefined when `from` is not on the line.
 *
 * An empty `to` deletes a class: one space next to it goes too, so no gap is left in the list, and an
 * attribute the deletion empties is removed (`<TableCell className="p-[16px]">` → `<TableCell>`).
 */
export function replaceInLine(line: string, column: number, from: string, to: string): string | undefined {
  const near = line.indexOf(from, Math.max(0, column - 1));
  const at = near >= 0 ? near : line.indexOf(from);
  if (at < 0) return undefined;
  let start = at;
  let end = at + from.length;
  if (to === "") {
    if (line[end] === " ") end++;
    else if (start > 0 && line[start - 1] === " ") start--;
  }
  const next = line.slice(0, start) + to + line.slice(end);
  return to === "" ? next.replace(/\s+(?:className|class)=(?:""|''|\{""\}|\{''\}|\{``\})/, "") : next;
}
