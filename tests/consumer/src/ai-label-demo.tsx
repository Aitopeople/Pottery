import { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  CircleCheck,
  CircleHelp,
  ClipboardList,
  FileText,
  GalleryHorizontal,
  History,
  Info,
  Layers,
  MessageCircle,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Table2,
  Undo2,
  WandSparkles,
  X,
} from "lucide-react";
import { AILabel } from "@/components/ui/ai-label";
import { aiLabelIcons } from "@/components/ui/ai-label-icons";
import { AIRevisionActions } from "@/components/ui/ai-label-actions";
import { AIProposal } from "@/components/ui/ai-label-proposal";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { FieldCount } from "@/components/ui/field-count";
import { Message } from "@/components/ui/message";
import { Timeline } from "@/components/ui/timeline";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Ceramics } from "./pages/ceramics";
import { workshops, questions } from "./pages/studio-data";
import { labels, useWorkshopDraft, type Draft, type Stage } from "./pages/use-workshop-draft";
import "@/styles/global.css";
import "./styles/ai-label-demo.css";

const views = [
  { key: "form", label: "폼", title: "클래스 소개 작성", icon: FileText, caption: "소개 문구" },
  { key: "table", label: "테이블", title: "클래스 목록", icon: Table2, caption: "목록 요약" },
  { key: "card", label: "카드", title: "추천 클래스", icon: GalleryHorizontal, caption: "홍보 문구" },
  { key: "chat", label: "채팅", title: "수강 문의", icon: MessageCircle, caption: "답변 초안" },
] as const;
type View = (typeof views)[number];
const data = (view: View, i: number) => {
  if (view.key === "form") return workshops[0].form!;
  if (view.key === "chat") return questions[i].answers;
  return workshops[i][view.key];
};
const icons = aiLabelIcons();
const hasValue = (d: Draft) => !!d.original || d.edited;
function Origin({ draft, source, context }: { draft: Draft; source: string; context: string }) {
  if (!draft.original) return draft.edited ? <span className="notice">직접 입력</span> : null;
  const text = draft.edited ? "AI 초안 수정됨" : "AI 생성";
  return (
    <AIExplanation
      title="생성 정보"
      triggerProps={{ "aria-label": text + " · " + context + " 생성 정보" }}
      trigger={<AILabel stage={draft.edited ? "edited" : "generated"} icons={icons} />}
      contentProps={{ className: "origin-box" }}
      sources={
        <dl>
          <dt>참고 자료</dt>
          <dd>{source}</dd>
          <dt>작성 방식</dt>
          <dd>로컬 예시 응답</dd>
        </dl>
      }
      guidance={<p className="muted">게시하기 전에 일정과 내용을 확인하세요.</p>}
    >
      <p>
        {draft.edited
          ? "AI가 만든 초안을 사용자가 수정했습니다."
          : "AI가 작성한 문구를 그대로 사용 중입니다."}
      </p>
    </AIExplanation>
  );
}

const detail: Record<Stage, string> = {
  empty: "아래의 생성 버튼으로 첫 초안을 만듭니다.",
  generating: "첫 초안을 작성하고 있습니다.",
  ready: "원문에 AI 생성 표시가 붙었습니다.",
  manual: "직접 입력한 내용을 유지합니다.",
  cleared: "입력한 내용을 지웠습니다.",
  failed: "기존 내용은 유지됩니다. 다시 생성해 보세요.",
  edited: "편집한 값과 AI 원문을 따로 보관합니다.",
  restored: "마지막으로 적용한 AI 원문으로 돌아왔습니다.",
  regenerating: "현재 값은 그대로 두고 새 제안을 만듭니다.",
  review: "새 문구를 확인하고 적용 여부를 정하세요.",
  applied: "적용한 제안이 새로운 복원 기준입니다.",
  stopped: "생성을 중지했습니다. 기존 값은 유지됩니다.",
  discarded: "새 제안을 버리고 기존 값을 유지했습니다.",
};
function Journal({ d, subject }: { d: Draft; subject: string }) {
  return (
    <aside className="journal panel">
      <div className="line">
        <h2>
          <History size={18} /> 변경 기록
        </h2>
        <span className="live">
          <i />
          실시간
        </span>
      </div>
      <p className="subject">{subject}</p>
      <Timeline label="변경 기록" order="given">
        {d.log.map((stage, i) => {
          const current = i === d.log.length - 1;
          const Mark = current
            ? stage === "edited" || stage === "manual"
              ? Pencil
              : stage === "restored"
                ? Undo2
                : stage === "generating" || stage === "regenerating"
                  ? RefreshCw
                  : stage === "review"
                    ? Sparkles
                    : stage === "empty"
                      ? ClipboardList
                      : stage === "stopped" || stage === "discarded"
                        ? X
                        : CircleCheck
            : Check;
          return (
            <li key={i + stage} className={current ? "current" : ""}>
              <span className="point">
                <Mark size={current ? 16 : 14} className={current && d.generating ? "turn" : ""} />
              </span>
              <div>
                <b>{labels[stage]}</b>
                {current && <p>{detail[stage]}</p>}
              </div>
            </li>
          );
        })}
      </Timeline>
      <span role="status" className="sr-only">{labels[d.latest]}</span>
      <div className="tip">
        <strong>
          <CircleHelp size={16} />{" "}
          {d.auto ? (d.done ? "재생을 마쳤습니다" : "자동 재생 중인 예시") : "직접 해보기"}
        </strong>
        <p>
          {d.auto
            ? "직접 편집한 내용은 유지됩니다. 재생을 마치면 이전 화면으로 돌아갈 수 있습니다."
            : !hasValue(d)
              ? "첫 문구를 생성한 뒤 AI 라벨을 눌러 출처를 확인하세요."
              : d.candidate
                ? "새 제안을 적용하거나 버려 보세요. 적용하기 전까지는 기존 내용이 유지됩니다."
                : !d.original
                  ? "직접 입력한 내용은 새 제안을 적용할 때까지 유지됩니다."
                : d.edited
                  ? "원본을 복원하거나 다시 생성해 보세요. 새 제안은 직접 적용할 때만 반영됩니다."
                  : "AI 라벨을 누르면 생성 근거가 열립니다. 내용을 바꿔 보고 원본을 복원해 보세요."}
        </p>
      </div>
    </aside>
  );
}

function Content({
  view,
  drafts,
  selected,
  pick,
}: {
  view: View;
  drafts: Draft[];
  selected: number;
  pick: (n: number) => void;
}) {
  const d = drafts[selected],
    w = workshops[selected];
  const form = view.key === "form",
    chat = view.key === "chat",
    table = view.key === "table",
    card = view.key === "card";
  const id = useId(),
    area = useRef<HTMLTextAreaElement>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const context = chat ? questions[selected].source : w.name;
  const source = (n: number) =>
    chat ? questions[n].source : workshops[n].name + " · " + workshops[n].day + " · " + workshops[n].length;
  const attribution = (n: number) => (
    <Origin draft={drafts[n]} context={chat ? "답변" : workshops[n].name} source={source(n)} />
  );
  const shown = form || editing;
  const backToEditor = () => {
    setNotice("");
    setEditing(true);
    requestAnimationFrame(() => area.current?.focus());
  };
  const finish = (fn: () => void, text: string) => {
    fn();
    setNotice(text);
    if (!form) setEditing(false);
    requestAnimationFrame(() => document.getElementById(id + "-gen")?.focus());
  };
  const choose = (n: number) => {
    setEditing(false);
    setNotice("");
    pick(n);
  };
  const empty = d.generating ? "초안 작성 중…" : "아직 생성한 내용이 없습니다.";
  const preview = (item: Draft) =>
    item.value || (item.edited ? "내용 없음" : item.generating ? "초안 작성 중…" : "생성 전");
  return (
    <section className="workspace panel" aria-label={view.title}>
      <div className="line panel-title">
        <h2>{view.title}</h2>
        {view.key === "form" && <span className="notice">프로그램 등록</span>}
        {table && <span className="notice">총 3개</span>}
        {chat && <span className="notice">전송 전 미리보기</span>}
        {card && <span className="notice">모집 안내</span>}
      </div>
      {form && (
        <div className="course">
          <div className="thumb">
            <Ceramics index={0} />
          </div>
          <div>
            <b>{w.name}</b>
            <p>
              {w.day} <em>·</em> {w.length} <em>·</em> 정원 {w.seats}명
            </p>
          </div>
        </div>
      )}
      {table && (
        <div className="data">
          <Table aria-label="클래스별 홍보 요약">
            <TableHeader>
              <TableRow>
                <TableHead>클래스</TableHead>
                <TableHead>한 줄 요약</TableHead>
                <TableHead>선택</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workshops.map((row, n) => (
                <TableRow key={row.name} selected={selected === n}>
                  <TableCell>
                    <div className="row-thumb">
                      <div className="thumb">
                        <Ceramics index={n} />
                      </div>
                      <b>{row.name}</b>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="cell-copy">
                      <span>{preview(drafts[n])}</span>
                      {attribution(n)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <input
                      type="radio"
                      name={id}
                      aria-label={row.name}
                      checked={selected === n}
                      disabled={d.auto}
                      onChange={() => choose(n)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {card && (
        <div className={d.auto ? "decks replaying" : "decks"}>
          {workshops.map((item, n) => (
            <Card key={item.name} variant="outlined" className={"poster " + (selected === n ? "chosen" : "")}>
              <Ceramics index={n} />
              <div className="poster-body">
                <span className="notice">{item.day}</span>
                <h3>{item.name}</h3>
                <p>{preview(drafts[n])}</p>
                <div>{attribution(n)}</div>
                <Button
                  type="button"
                  variant={selected === n ? "soft" : "ghost"}
                  size="sm"
                  aria-label={item.name + (selected === n ? " 선택됨" : " 선택")}
                  aria-pressed={selected === n}
                  disabled={d.auto}
                  onClick={() => choose(n)}
                >
                  {selected === n ? <Check size={14} /> : null}
                  {selected === n ? "선택됨" : "선택"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {chat && (
        <div className="chat">
          <label className="question">
            문의 선택
            <select
              aria-label="문의 선택"
              value={selected}
              onChange={(e) => choose(Number(e.target.value))}
              disabled={d.auto}
            >
              {["첫 수업", "준비물", "작품 수령"].map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <Message from="user" name="수강생">
            {questions[selected].q}
          </Message>
          <Message
            from="assistant"
            avatar={
              <span className="bot">
                <Sparkles size={18} />
              </span>
            }
            header={
              <span className="inline">
                <b>공방 도우미</b>
                {attribution(selected)}
              </span>
            }
            bubble={false}
          >
            <div className="answer">{hasValue(d) ? preview(d) : empty}</div>
          </Message>
        </div>
      )}
      {(table || card) && (
        <div className="selection">
          <Check size={16} />
          <b>{context}</b>
          <span>{view.caption}</span>
        </div>
      )}
      {shown && (
        <div className="edit">
          <div className="line">
            <span className="inline">
              <label htmlFor={id}>{view.caption}</label>
              {form && <span id={id + "-label"}>{attribution(selected)}</span>}
            </span>
            <FieldCount value={d.value} format={(n) => n + "자"} />
          </div>
          <Textarea
            id={id}
            aria-describedby={form && hasValue(d) ? id + "-label" : undefined}
            ref={area}
            rows={form ? 4 : 2}
            autoGrow
            readOnly={d.auto}
            value={d.value}
            placeholder={empty}
            onChange={(e) => {
              d.edit(e.currentTarget.value);
              setNotice("");
            }}
          />
        </div>
      )}
      <div className="actions commands">
        <AIRevisionActions disabled={d.auto} actions={[
          !form && hasValue(d) && {
            id: id + "-edit",
            action: editing ? "finish" : "edit",
            icon: editing ? <Check size={16} /> : <Pencil size={16} />,
            onClick: () => editing ? setEditing(false) : backToEditor(),
          },
          d.edited && !!d.original && {
            action: "restore",
            icon: <Undo2 size={16} />,
            onClick: () => {
              d.restore();
              setNotice("원본을 복원했습니다.");
              requestAnimationFrame(() => document.getElementById(id + "-gen")?.focus());
            },
          },
          {
            id: id + "-gen",
            action: d.generating ? "stop" : hasValue(d) ? "regenerate" : "generate",
            variant: d.generating ? "secondary" : "soft",
            disabled: !!d.candidate,
            focusableWhenDisabled: !!d.candidate,
            icon: d.generating ? <Square size={14} fill="currentColor" /> :
              hasValue(d) ? <RefreshCw size={16} /> : <WandSparkles size={16} />,
            onClick: () => {
              setNotice("");
              d.generating ? d.stop() : d.generate();
            },
          },
        ]} />
        {form && (
          <Button
            className="store"
            size="sm"
            disabled={!d.value.trim() || d.auto || d.generating || !!d.candidate}
            aria-expanded={previewOpen}
            onClick={() => setPreviewOpen(!previewOpen)}
          >
            {previewOpen ? "미리보기 닫기" : "미리보기"}
          </Button>
        )}
      </div>
      <AIProposal
        revision={d}
        className="proposal"
        heading={
          <div className="inline">
            <AILabel stage={d.generating ? "generating" : "generated"} icons={icons} motion="spin" />
            <b>{hasValue(d) ? "새 제안" : "첫 초안"}</b>
          </div>
        }
      >
        <div className="actions">
          <AIRevisionActions disabled={d.auto} actions={[
            { action: "accept", variant: "primary", icon: <Check size={16} />,
              onClick: () => finish(d.accept, "새 제안을 적용했습니다.") },
            { action: "dismiss", onClick: () => finish(d.discard, "기존 내용을 유지했습니다.") },
          ]} />
        </div>
      </AIProposal>
      {previewOpen && form && (
        <div className="preview">
          <Ceramics index={0} />
          <div>
            <h3>{w.name}</h3>
            <p>{d.value}</p>
            {attribution(0)}
          </div>
        </div>
      )}
      {notice && (
        <p role="status" className="feedback">
          {notice}
        </p>
      )}
    </section>
  );
}

function Session({
  view,
  auto,
  resets,
  initial,
  onPick,
  close,
}: {
  view: View;
  auto: boolean;
  resets?: number[];
  initial: number;
  onPick: (i: number) => void;
  close: () => void;
}) {
  const [selected, pick] = useState(initial);
  const drafts = [
    useWorkshopDraft(data(view, 0), view.key + "-0", auto && selected === 0, resets?.[0] ?? 0),
    useWorkshopDraft(data(view, 1), view.key + "-1", auto && selected === 1, resets?.[1] ?? 0),
    useWorkshopDraft(data(view, 2), view.key + "-2", auto && selected === 2, resets?.[2] ?? 0),
  ];
  const d = drafts[selected];
  const banner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!auto) return;
    banner.current?.focus({ preventScroll: true });
    if (window.innerHeight < 1080) banner.current?.scrollIntoView({ block: "start" });
  }, [auto]);
  return (
    <>
      {auto && (
        <div className="playing" ref={banner} tabIndex={-1}>
          <span className="inline">
            {d.done ? <CircleCheck size={16} /> : <Play size={16} fill="currentColor" />}
            {d.done ? "재생 완료" : "자동 재생"}
            <span>·</span>
            {labels[d.latest]}
          </span>
          <Button variant="text" size="sm" onClick={close}>
            {d.done ? "직접 해보기" : "재생 종료"}
          </Button>
        </div>
      )}
      <div className="scene">
        <Content
          key={resets?.join("-")}
          view={view}
          drafts={drafts}
          selected={selected}
          pick={(n) => {
            pick(n);
            onPick(n);
          }}
        />
        <Journal
          d={d}
          subject={
            view.key === "chat" ? questions[selected].source : workshops[selected].name + " · " + view.caption
          }
        />
      </div>
    </>
  );
}

function Example({ view, active }: { view: View; active: boolean }) {
  const [auto, play] = useState(false),
    [resets, startOver] = useState([0, 0, 0]);
  const [row, select] = useState(0);
  const close = () => {
    play(false);
    requestAnimationFrame(() =>
      document.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus(),
    );
  };
  useEffect(() => {
    if (!active) play(false);
  }, [active]);
  return (
    <div>
      <div className="control-line">
        <span className="hint">
          <Info size={16} />{" "}
          {auto
            ? "예시로 재생합니다. 편집 중인 내용은 바뀌지 않습니다."
            : "AI 표시를 눌러 근거를 확인하고 직접 수정해 보세요."}
        </span>
        {!auto && (
          <span className="inline">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => startOver((list) => list.map((n, i) => (i === row ? n + 1 : n)))}
            >
              <RotateCcw size={16} />
              초기화
            </Button>
            <Button size="sm" variant="primary" onClick={() => play(true)}>
              <Play fill="currentColor" size={14} />
              흐름 재생
            </Button>
          </span>
        )}
      </div>
      <div hidden={auto}>
        <Session view={view} auto={false} resets={resets} initial={row} onPick={select} close={close} />
      </div>
      {auto && <Session view={view} auto initial={row} onPick={select} close={close} />}
    </div>
  );
}

const linkedView = () => views.find((v) => v.key === location.hash.slice(1))?.key ?? "form";
function App() {
  const [view, setView] = useState<string>(linkedView);
  useEffect(() => {
    const sync = () => setView(linkedView());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <PotteryProvider locale="ko">
      <header className="top">
        <div className="bounds">
          <div className="brand">
            <Layers size={24} strokeWidth={2.4} />
            Pottery
          </div>
          <span className="slash">/</span>
          <span className="path">컴포넌트 데모</span>
          <span className="mode">
            <i />
            로컬 시뮬레이션
          </span>
        </div>
      </header>
      <main className="bounds">
        <div className="intro">
          <h1>AI 라벨 체험</h1>
          <p>생성한 문구에 출처를 표시하고, 수정한 내용과 새 제안을 비교해 보세요.</p>
        </div>
        <Tabs
          value={view}
          onValueChange={(v) => {
            setView(String(v));
            history.replaceState(null, "", "#" + String(v));
          }}
        >
          <TabsList aria-label="사용 화면" className="views" indicatorClassName="bar">
            {views.map((v) => (
              <TabsTab value={v.key} key={v.key}>
                <v.icon size={17} />
                {v.label}
              </TabsTab>
            ))}
          </TabsList>
          {views.map((v) => (
            <TabsPanel key={v.key} value={v.key} keepMounted className="tab-body">
              <Example view={v} active={view === v.key} />
            </TabsPanel>
          ))}
        </Tabs>
        <footer>
          수업 정보와 답변은 예시입니다. 입력 내용은 외부로 전송되지 않으며 새로고침하면 초기화됩니다.
        </footer>
      </main>
    </PotteryProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
