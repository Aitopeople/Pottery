export interface DiffLine {
  type: " " | "+" | "-";
  text: string;
  /** Line number in the old (for " " and "-") or new (for "+") file. */
  line: number;
}

/** Line diff by longest common subsequence. Token and source files are small, so O(n·m) is fine. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r\n/g, "\n").split("\n");
  const b = after.replace(/\r\n/g, "\n").split("\n");
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ type: " ", text: a[i], line: i + 1 });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ type: "-", text: a[i], line: i + 1 });
      i++;
    } else {
      out.push({ type: "+", text: b[j], line: j + 1 });
      j++;
    }
  }
  while (i < a.length) out.push({ type: "-", text: a[i], line: ++i });
  while (j < b.length) out.push({ type: "+", text: b[j], line: ++j });
  return out;
}

/** Keep changed lines plus `context` lines around them. */
export function compactDiff(lines: DiffLine[], context = 2): DiffLine[] {
  const keep = new Set<number>();
  lines.forEach((l, idx) => {
    if (l.type === " ") return;
    for (let k = idx - context; k <= idx + context; k++) keep.add(k);
  });
  return lines.filter((_, idx) => keep.has(idx));
}
