import type { DiffLine } from "./api.ts";

export function Diff({ file, lines }: { file: string; lines: DiffLine[] }) {
  return (
    <figure className="diff">
      <figcaption className="mono">{file}</figcaption>
      <pre>
        {lines.map((l, i) => (
          <div key={i} className={l.type === "+" ? "add" : l.type === "-" ? "del" : ""}>
            <span className="ln">{l.line}</span>
            <span className="sign">{l.type}</span>
            {l.text}
          </div>
        ))}
      </pre>
    </figure>
  );
}
