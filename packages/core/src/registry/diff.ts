export interface DiffLine {
  type: " " | "+" | "-";
  text: string;
  /** Line number in the old (for " " and "-") or new (for "+") file. */
  line: number;
}

/**
 * Line diff by longest common subsequence. The lines shared at the start and the end are matched
 * first, so the O(n·m) table only covers the changed middle: a one-line edit in a 3,000-line file
 * costs a scan, not a 3,000×3,000 table (220 ms and 120 MB before this).
 */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r\n/g, "\n").split("\n");
  const b = after.replace(/\r\n/g, "\n").split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const out: DiffLine[] = [];
  for (let k = 0; k < start; k++) out.push({ type: " ", text: a[k], line: k + 1 });

  const n = endA - start;
  const m = endB - start;
  // Generated or minified modules can have huge unrelated middles. A full replacement is still
  // an exact diff and avoids allocating a quadratic table for these files.
  if (n * m > 2_000_000 || !n || !m) {
    for (let i = start; i < endA; i++) out.push({ type: "-", text: a[i], line: i + 1 });
    for (let j = start; j < endB; j++) out.push({ type: "+", text: b[j], line: j + 1 });
    for (let k = endA; k < a.length; k++) out.push({ type: " ", text: a[k], line: k + 1 });
    return out;
  }
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[start + i] === b[start + j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[start + i] === b[start + j]) {
      out.push({ type: " ", text: a[start + i], line: start + i + 1 });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ type: "-", text: a[start + i], line: start + i + 1 });
      i++;
    } else {
      out.push({ type: "+", text: b[start + j], line: start + j + 1 });
      j++;
    }
  }
  while (i < n) out.push({ type: "-", text: a[start + i], line: start + ++i });
  while (j < m) out.push({ type: "+", text: b[start + j], line: start + ++j });

  for (let k = endA; k < a.length; k++) out.push({ type: " ", text: a[k], line: k + 1 });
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
