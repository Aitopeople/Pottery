// Production consumers for the local size and interaction comparison. No product telemetry.
const table = `import {useMemo,useState} from "react";
import {DataTable} from "@/components/ui/data-table";
import {Input} from "@/components/ui/input";
const data = Array.from({length:count},(_,idx)=>({
  code: String(idx+1).padStart(5,"0"),
  name: idx % 4 === 0 ? "실험실에서 제작한 비정형 장식용 도자기 수업 #"+idx : "연습 작품 #"+idx,
  date: "2026-12-"+(10+idx%19),
  mass: idx * 71 % 223,
}));
const columns = [
  {key:"code",header:"번호",width:120,cell:row=>row.code},
  {key:"name",header:"작품",width:186,cell:row=>row.name},
  {key:"date",header:"날짜",flex:1,cell:row=>row.date},
  {key:"mass",header:"질량",width:140,cell:row=>row.mass+"g",align:"right",sortable:true}
];
function App(){
  const [q,search]=useState("");
  const rows=useMemo(()=>data.filter(row=>row.name.includes(q)),[q]);
  return <>
    <Input aria-label="검색" value={q} onChange={e=>search(e.target.value)} />
    <DataTable rows={rows} columns={columns} getRowId={row=>row.code} selectable maxHeight="65vh"
      aria-label="작품" />
  </>;
}`;
const board = `import {useState} from "react";
import {DragDrop,Sortable,Draggable,DragHandle} from "@/components/ui/drag-drop";
import {Button} from "@/components/ui/button";
const zones=["A","B","C"];
function App(){
  const [rows,setRows]=useState(()=>Array.from({length:count},(_,i)=>({id:String(i+1),zone:zones[i%3]})));
  const move=({id,to,beforeId})=>setRows(rows=>{
    const next=rows.filter(i=>i.id!==id);
    const index=next.findIndex(i=>i.id===beforeId);
    next.splice(index<0?next.length:index,0,{id,zone:to});
    return next;
  });
  return <DragDrop onMove={move}><div className="grid grid-cols-3 gap-md">{zones.map((zone,z)=>
    <Sortable key={zone} zoneId={zone} className="flex flex-col gap-sm overflow-y-auto max-h-[65vh]">
      {rows.filter(i=>i.zone===zone).map(({id})=>
        <Draggable key={id} itemId={id} preview={<span>작업 {id}</span>}>
          <div className="flex items-center gap-sm p-sm bg-surface">
            <DragHandle>⠿</DragHandle>작업 {id}
            <Button aria-label={"다음 열로 "+id} onClick={()=>move({id,to:zones[(z+1)%3]})}>이동</Button>
          </div>
        </Draggable>)}
    </Sortable>)}</div></DragDrop>;
}`;

// The shipped board template: menus, checkboxes, dates and search on every card.
const kanban = `import {KanbanBoard} from "@/pages/kanban-board";
const stages=["todo","doing","done"].map(id=>({id,label:id}));
const content={title:"작업",stages,tasks:Array.from({length:count},(_,i)=>({
  id:"T-"+(i+1),stage:stages[i%3].id,team:i%2?"전시팀":"체험팀",due:new Date(2026,11,1+i%28),
  title:i%4===0?"실험실에서 쓸 재료를 나누어 담기 "+i:"연습 작품 확인하기 "+i,
}))};
function App(){return <KanbanBoard content={content} />}`;

const form = `import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
function App(){return <form><Input aria-label="제목" /><Button type="submit">저장</Button></form>}`;
const chart = `import {Bars} from "@/components/ui/chart.stories";
function App(){return Bars.render()}`;
const dashboard = `import {Default} from "@/pages/dashboard-overview.stories";
function App(){return Default.render()}`;

export const fixtures = Object.fromEntries(Object.entries({form,table,board,kanban,chart,dashboard}).map(([name, source])=>[
  name, `import { createRoot } from "react-dom/client";
import "./global.css";
const count=Number(location.search.slice(1))||20;
${source}
createRoot(document.getElementById("root")).render(<App/>);`,
]));
