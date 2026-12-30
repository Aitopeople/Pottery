import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, Columns3 } from "lucide-react";
import "@/styles/global.css";
import { Journal } from "./pages/spacing/journal";
import { Prints } from "./pages/spacing/prints";
import { Sales } from "./pages/spacing/sales";
import "./pages/spacing/pages.css";
import "./styles/layout-preview.css";

const examples = [
  { id: "journal", title: "여행 매거진", View: Journal, description: "두 행에 걸친 사진을 모바일에서는 제목과 도입부 사이에 배치합니다." },
  { id: "prints", title: "포스터 숍", View: Prints, description: "상품의 최소 너비를 기준으로 한 줄에 들어갈 수 있는 수량을 정합니다." },
  { id: "sales", title: "매출 대시보드", View: Sales, description: "작은 화면에서는 총매출을 맨 위에 두고, 추이와 채널 분석을 세로로 쌓습니다." },
];
const params = new URLSearchParams(location.search);
const active = examples.find(e => e.id === params.get("page")) ?? examples[0];
const single = "?page=" + active.id + "&single";

function Viewport({ width, guides }: { width: number; guides: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [metrics, measure] = useState("");
  const [doc, loaded] = useState<Document | null>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el?.parentElement) return;
    const host = el.parentElement;
    const resize = new ResizeObserver(() => {
      const scale = host.clientWidth / width;
      el.style.transform = "scale(" + scale + ")";
      host.style.height = 900 * scale + "px";
    });
    resize.observe(host);
    return () => resize.disconnect();
  }, [width]);
  useLayoutEffect(() => {
    if (!doc) return;
    const grid = doc.querySelector<HTMLElement>("[data-guide]");
    if (!grid) return;
    const observer = new ResizeObserver(() => {
      const css = getComputedStyle(grid);
      const count = css.gridTemplateColumns.split(" ").length;
      const gap = parseFloat(css.columnGap);
      const gutter = grid.getBoundingClientRect().left;
      measure(count + "열 · 열 간격 " + Math.round(gap) + "px · 여백 " + Math.round(gutter) + "px");
      grid.style.setProperty("--guide-columns", String(count));
      grid.style.setProperty("--guide-gap", gap + "px");
    });
    observer.observe(grid);
    grid.toggleAttribute("data-guided", guides);
    return () => observer.disconnect();
  }, [doc, guides]);
  const label = (width > 600 ? "데스크톱" : "모바일") + " " + width + "px";
  return <section className="viewport-example">
    <div className="view-size"><a target="_blank" rel="noreferrer" href={single}>{label} <ArrowUpRight size={15}/></a><span>{metrics}</span></div>
    <div className="frame-box"><iframe src={single} ref={frame} title={label} width={width} height={900}
      onLoad={e => loaded(e.currentTarget.contentDocument)} /></div>
  </section>;
}

function Comparison() {
  const [guides, show] = useState(false);
  return <main className="compare-layouts">
    <header>
      <h1>Pottery <span>/</span> 반응형 레이아웃</h1>
      <nav>{examples.map(example =>
        <a key={example.id} aria-current={example === active ? "page" : undefined} href={"?page=" + example.id}>{example.title}</a>)}</nav>
      <button aria-pressed={guides} onClick={() => show(!guides)}><Columns3 size={17}/> 열 표시</button>
    </header>
    <p>{active.description}</p>
    <div className="views">
      <Viewport width={1280} guides={guides} />
      <Viewport width={390} guides={guides} />
    </div>
  </main>;
}

createRoot(document.getElementById("root")!).render(params.has("single") ? <active.View/> : <Comparison/>);
