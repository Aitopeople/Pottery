import { X, Search, Plus, ArrowRight, Pause, Play } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export default {
  title: "Actions/Button",
  component: Button,
  args: { size: "md", variant: "primary", flush: false, disabled: false, loading: false, children: sample({ en: "Save", ko: "저장" }) },
  argTypes: {
    variant: { options: ["primary", "soft", "secondary", "ghost", "text", "danger", "custom"] },
    size: { options: ["sm", "md", "lg"] },
    targetSize: { options: ["auto", "surface", "touch", "spacious"] },
  },
};

export const Primary = { tags: ["density-aware"], args: { variant: "primary" } };
export const ActionChoices = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button><PotteryIcon name="add" glyph={Plus} />{sample({ en: "Add", ko: "추가" })}</Button>
      <Button variant="soft">{sample({ en: "Continue", ko: "계속" })}<PotteryIcon name="right" glyph={ArrowRight} /></Button>
      <Button variant="secondary">{sample({ en: "Compare", ko: "비교" })}</Button>
      <Button variant="text">{sample({ en: "Show details", ko: "상세 보기" })}</Button>
      <Button variant="ghost" iconOnly aria-label={sample({ en: "Search", ko: "검색" })}><PotteryIcon name="search" glyph={Search} /></Button>
      <Button variant="ghost" iconOnly aria-label={sample({ en: "Close", ko: "닫기" })}><PotteryIcon name="close" glyph={X} /></Button>
    </div>
  ),
};
function RowActions() {
  const [running, setRunning] = useState([true, false, true]);
  const names = sample({ en: ["Opening", "Interview", "Credits"], ko: ["오프닝", "인터뷰", "엔딩"] });
  const allRunning = running.every(Boolean);
  return <div className="grid w-full max-w-[30rem] gap-sm text-body-sm">
    <div className="flex flex-wrap items-center justify-between gap-xs">
      <strong>{sample({ en: "Exports", ko: "영상 내보내기" })}</strong>
      <Button variant="text" size="sm" onClick={() => setRunning(running.map(() => !allRunning))}>
        {allRunning ? sample({ en: "Pause all", ko: "모두 일시정지" }) : sample({ en: "Resume all", ko: "모두 재개" })}
      </Button>
    </div>
    <ul className="divide-y divide-line">
      {names.map((name, i) => {
        const active = running[i];
        const action = active ? sample({ en: "Pause", ko: "일시정지" }) : sample({ en: "Resume", ko: "재개" });
        return <li key={name} className="flex flex-wrap items-center gap-sm py-xs">
          <span className="me-auto">{name}</span>
          <span className="text-fg-subtle">{active ? sample({ en: "Running", ko: "진행 중" }) : sample({ en: "Paused", ko: "일시정지됨" })}</span>
          <Button size="sm" variant={active ? "ghost" : "soft"} aria-label={action + " · " + name}
            onClick={() => setRunning(prev => prev.map((value, index) => index === i ? !value : value))}>
            {active ? <PotteryIcon name="pause" glyph={Pause} /> : <PotteryIcon name="play" glyph={Play} />}
            {action}
          </Button>
        </li>;
      })}
    </ul>
  </div>;
}

export const RepeatedActions = { render: () => <RowActions /> };

export const Secondary = { args: { variant: "secondary" } };
export const Ghost = { args: { variant: "ghost" } };
export const Flush = { args: { variant: "ghost", flush: true } };
export const Danger = { args: { variant: "danger", children: sample({ en: "Delete", ko: "삭제" }) } };
export const Disabled = { args: { disabled: true } };
export const Sizes = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button size="sm">{sample({ en: "Small", ko: "작게" })}</Button>
      <Button size="md">{sample({ en: "Default", ko: "기본" })}</Button>
      <Button size="lg">{sample({ en: "Large", ko: "크게" })}</Button>
    </div>
  ),
};
export const IconOnly = {
  tags: ["density-aware"],
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button iconOnly size="sm" variant="ghost" aria-label={sample({ en: "Close", ko: "닫기" })}>
        <PotteryIcon name="close" glyph={X} />
      </Button>
      <Button iconOnly targetSize="touch" variant="secondary" aria-label={sample({ en: "Search", ko: "검색" })}>
        <PotteryIcon name="search" glyph={Search} size="lg" />
      </Button>
      <Button iconOnly size="lg" targetSize="spacious" aria-label={sample({ en: "Add", ko: "추가" })}>
        <PotteryIcon name="add" glyph={Plus} size="xl" />
      </Button>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
export const Loading = { args: { loading: true, children: sample({ en: "Saving…", ko: "저장 중…" }) } };

export const StateMatrix = {
  tags: ["density-aware"],
  render: () => (
    <div className="flex flex-col gap-md">
      {(["primary", "secondary", "soft", "text", "ghost", "danger"] as const).map(variant => (
        <div key={variant} className="flex flex-wrap items-center gap-sm">
          <Button variant={variant}>{sample({ en: "Save", ko: "저장" })}</Button>
          <Button variant={variant} loading>{sample({ en: "Saving…", ko: "저장 중…" })}</Button>
          <Button variant={variant} disabled>{sample({ en: "Unavailable", ko: "사용 불가" })}</Button>
        </div>
      ))}
      <Button variant="ghost" aria-pressed>{sample({ en: "Pinned", ko: "고정됨" })}</Button>
    </div>
  ),
};

const saveLabel = () => sample({ en: "Save", ko: "저장" });
const retryLabel = () => sample({ en: "Try again", ko: "다시 시도" });
const saving = () => sample({ en: "Saving…", ko: "저장 중…" });

/** Lock immediately. Show the progress label only if the save takes long enough to notice. */
function SaveAction({ save }: { save: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "pending" | "failed" | "saved">("idle");
  const [delayed, setDelayed] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    if (state !== "pending") return;
    const timer = setTimeout(() => setDelayed(true), 200);
    return () => clearTimeout(timer);
  }, [state]);
  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    setState("pending");
    try {
      await save();
      setState("saved");
    } catch {
      setState("failed");
    } finally {
      busy.current = false;
      setDelayed(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-sm text-body-sm">
      <Button loading={state === "pending"} onClick={() => void submit()}>
        {state === "failed" ? retryLabel() : delayed ? saving() : saveLabel()}
      </Button>
      <span role="status" className={state === "saved" ? undefined : "sr-only"}>{state === "saved" ? sample({ en: "Saved", ko: "저장했어요" }) : delayed ? saving() : ""}</span>
      {state === "failed" && <span role="alert" className="text-danger-fg">
        {sample({ en: "Couldn't save. Check your connection and try again.", ko: "저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." })}
      </span>}
    </div>
  );
}
const start = () => ({ click: { role: "button", name: saveLabel() } });
export const FastSave = {
  render: () => <SaveAction save={async () => {}} />,
  flow: () => [start()],
};
export const SlowSave = {
  render: () => <SaveAction save={() => new Promise<void>(() => {})} />,
  flow: () => [start(), { waitFor: { role: "button", name: saving() } }],
};
export const FailedSave = {
  tags: ["reflow"],
  render: function Retry() {
    const first = useRef(true);
    return <SaveAction save={async () => {
      if (first.current) {
        first.current = false;
        throw new Error("Offline");
      }
    }} />;
  },
  flow: () => [start(), { waitFor: { role: "button", name: retryLabel() } }],
};
export const SaveRetried = {
  ...FailedSave,
  flow: () => [...FailedSave.flow(), { click: { role: "button", name: retryLabel() } }],
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: start().click }, { press: "Enter" },
    { expectFocus: { role: "button", name: retryLabel() } }, { press: "Enter" }, { expectFocus: start().click },
  ],
};

export const LocalSurface = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button variant="soft" className="rounded-full">
        <PotteryIcon name="add" glyph={Plus} />{sample({ en: "Add to collection", ko: "컬렉션에 추가" })}
      </Button>
      <Button variant="custom" targetSize="touch" className="shrink-0"
        surfaceClassName="bg-fg text-surface hover:not-data-disabled:underline active:not-data-disabled:opacity-80">
        {sample({ en: "View collection", ko: "컬렉션 보기" })}<PotteryIcon name="right" glyph={ArrowRight} />
      </Button>
    </div>
  ),
};

export const PrintMark = {
  args: {
    unstyled: true,
    className: "min-h-control-lg rounded-full border-2 px-lg font-mono underline focus-visible:outline-2 focus-visible:outline-offset-2 active:opacity-80 disabled:opacity-50",
    children: sample({ en: "Print this edition", ko: "이 판 인쇄" }),
  },
};
