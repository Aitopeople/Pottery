import { useEffect, useMemo, useState } from "react";
import { api, type CheckReport, type DashboardState } from "../api.ts";
import { editorLink, ruleLabel } from "./Drift.tsx";

interface TreeNode {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  drift: number;
  usesSystem: boolean;
  file?: CheckReport["files"][number];
}

function buildTree(report: CheckReport): TreeNode {
  const root: TreeNode = { name: "", path: "", children: new Map(), drift: 0, usesSystem: false };
  for (const file of report.files) {
    const active = file.findings.filter((f) => f.severity !== "off" && !f.baseline && !f.exception?.valid).length;
    let node = root;
    node.drift += active;
    const parts = file.file.split("/");
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join("/");
      if (!node.children.has(part)) node.children.set(part, { name: part, path, children: new Map(), drift: 0, usesSystem: false });
      node = node.children.get(part)!;
      node.drift += active;
      node.usesSystem ||= file.components.length > 0;
    });
    node.file = file;
  }
  return root;
}

function Tree({ node, selected, onSelect, depth = 0 }: { node: TreeNode; selected?: string; onSelect: (path: string) => void; depth?: number }) {
  const entries = [...node.children.values()].sort((a, b) => Number(!!a.file) - Number(!!b.file) || a.name.localeCompare(b.name));
  return (
    <ul className="tree">
      {entries.map((child) => (
        <li key={child.path}>
          <button className={`tree-item${selected === child.path ? " selected" : ""}`} style={{ paddingLeft: 8 + depth * 14 }} onClick={() => onSelect(child.path)}>
            <span className={child.file ? "tree-file" : "tree-dir"}>{child.name}</span>
            <span className="tree-badges">
              {child.usesSystem && <span className="pill">DS</span>}
              {child.drift > 0 && <span className="pill pill-error">{child.drift}</span>}
            </span>
          </button>
          {!child.file && <Tree node={child} selected={selected} onSelect={onSelect} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}

export function ProjectScreen({ state }: { state: DashboardState }) {
  const [report, setReport] = useState<CheckReport | undefined>();
  const [selected, setSelected] = useState<string | undefined>();
  useEffect(() => {
    api.drift().then(setReport);
  }, []);
  const tree = useMemo(() => (report ? buildTree(report) : undefined), [report]);
  const file = report?.files.find((f) => f.file === selected);
  const components = new Map(state.components.map((c) => [c.name, c]));

  if (!report || !tree) return <p className="muted">프로젝트를 분석하는 중…</p>;
  return (
    <div className="split narrow-left">
      <section className="panel">
        <header className="panel-head">
          <h2>프로젝트 탐색</h2>
        </header>
        <Tree node={tree} selected={selected} onSelect={setSelected} />
      </section>
      <section className="panel">
        {!file ? (
          <p className="muted">파일을 고르면 사용 중인 컴포넌트, 토큰, Drift를 보여준다. 코드는 편집기에서 연다.</p>
        ) : (
          <div className="file-detail">
            <header className="panel-head">
              <h2 className="mono">{file.file}</h2>
              <a className="button secondary" href={editorLink(state.project.root, file.file, 1)}>
                편집기에서 열기
              </a>
            </header>
            <h3>사용 중인 컴포넌트</h3>
            {file.components.length === 0 ? (
              <p className="muted">디자인 시스템 컴포넌트를 쓰지 않는다.</p>
            ) : (
              <ul className="plain">
                {file.components.map((name) => {
                  const c = components.get(name);
                  return (
                    <li key={name}>
                      <strong>{name}</strong>{" "}
                      {c ? (
                        <span className="muted">
                          v{c.version} · {c.implementation} · {c.maturity}
                          {c.modified.length > 0 ? " · 원본 대비 수정됨" : " · 원본 그대로"}
                        </span>
                      ) : (
                        <span className="muted">lock에 없음 (직접 만든 컴포넌트)</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <h3>사용 토큰 {file.tokens.length}개</h3>
            <p className="mono small-text">{file.tokens.join(" · ") || "없음"}</p>
            <h3>Drift</h3>
            {file.findings.length === 0 ? (
              <p className="muted">없음</p>
            ) : (
              <ul className="plain">
                {file.findings.map((f, i) => (
                  <li key={i}>
                    <a className="mono" href={editorLink(state.project.root, f.file, f.line)}>
                      {f.line}:{f.column}
                    </a>{" "}
                    <strong>{ruleLabel(f.rule)}</strong> <code>{f.text}</code>
                    {f.baseline && <span className="pill">기존</span>}
                    {f.exception?.valid && <span className="pill">예외</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
