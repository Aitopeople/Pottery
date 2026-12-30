import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";
import { sample } from "@/lib/sample";

export default { title: "Actions/Toolbar", component: Toolbar };

export const Default = {
  keyboardFlow: () => {
    const print = { role: "button", name: sample({ en: "Print", ko: "인쇄" }) };
    return [
      { press: "Tab" }, { expectFocus: print },
      { press: "ArrowRight" }, { expectFocus: { role: "button", name: sample({ en: "Share", ko: "공유" }) } },
      { press: "ArrowLeft" }, { expectFocus: print },
    ];
  },
  tags: ["reflow"],
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const Disabled = {
  tags: ["reflow"],
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
      <ToolbarButton disabled>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarButton autoFocus>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
      <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
    </Toolbar>
  ),
};

/** Tools stacked in a column; `↑` and `↓` move between them and the separator runs across. */
export const Vertical = {
  render: () => (
    <Toolbar orientation="vertical" aria-label={sample({ en: "Document actions", ko: "문서 작업" })} className="w-fit">
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

import { useRef, useState } from "react";
import { useBatchActions } from "@/components/ui/toolbar-batch";

function SelectionActions() {
  const [ids, select] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const batch = useBatchActions("examples", ids, select);
  const rows = sample({en:["Sketch","Prototype","Poster"],ko:["스케치","시안","포스터"]});
  return <div className="grid w-full gap-sm">
    {batch.count > 0 && <Toolbar aria-label={sample({en:"Selection",ko:"선택 항목"})}>
      <span className="text-body-sm">{batch.count}{sample({en:" selected",ko:"개 선택"})}</span>
      <ToolbarButton disabled={batch.pending} onClick={async()=>{
        const retry = !failed && ids.includes(1);
        await batch.run(async()=>retry ? [1] : []);
        setFailed(retry);
        if (!retry) first.current?.focus();
      }}>{failed ? sample({en:"Retry",ko:"재시도"}) : sample({en:"Save",ko:"저장"})}</ToolbarButton>
      <ToolbarButton disabled={batch.pending} onClick={()=>{batch.clear();setFailed(false);first.current?.focus();}}>{sample({en:"Cancel",ko:"취소"})}</ToolbarButton>
    </Toolbar>}
    <div role="status" className="text-body-sm">{failed && sample({en:"Prototype failed. Retry the selection.",ko:"시안 저장에 실패했습니다. 선택 항목으로 다시 시도하세요."})}</div>
    {rows.map((name,id)=><label className="flex items-center gap-xs" key={name}>
      <input type="checkbox" ref={id===0 ? first : undefined} checked={ids.includes(id)}
        onChange={e=>{select(e.currentTarget.checked?[...ids,id]:ids.filter(i=>i!==id));if(id===1)setFailed(false);}}/>{name}
    </label>)}
  </div>;
}
export const BatchActions = { render: () => <SelectionActions /> };
