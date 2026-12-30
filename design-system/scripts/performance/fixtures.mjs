// Production consumers for the local size and interaction comparison. No product telemetry.
const table = `import {useMemo,useState} from "react";
import {Table} from "@/components/ui/table";
import {tableModel} from "@/components/ui/table-model";
import {sorting} from "@/components/ui/table-sorting";
import {selection} from "@/components/ui/table-selection";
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
    <Table model={tableModel({rows, columns, getRowId:row=>row.code, sorting:sorting(), selection:selection()})} maxHeight="65vh"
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


const form = `import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
function App(){return <form><Input aria-label="제목" /><Button type="submit">저장</Button></form>}`;
const chart = `import {Bars} from "@/components/ui/chart.stories";
function App(){return Bars.render()}`;

export const fixtures = Object.fromEntries(Object.entries({form,table,board,chart}).map(([name, source])=>[
  name, `import { createRoot } from "react-dom/client";
import "./global.css";
const count=Number(location.search.slice(1))||20;
${source}
createRoot(document.getElementById("root")).render(<App/>);`,
]));

// Opt-in production entry points. Keep them out of the interactive benchmarks.
export function tableEntries() {
  const entries = { empty: null, parts: null, main: null, rows: [], sort: ["sorting"],
    select: ["sorting", "selection"], virtual: ["sorting", "selection", "virtualRows"] };
  const basic = Object.fromEntries(Object.entries(entries).map(([key, features]) => {
    const source = ['import {createRoot} from "react-dom/client"', 'import "./global.css"'];
    let jsx = "<span>June</span>";
    if (key !== "empty") {
      source.push(`import {Table,TableBody,TableRow,TableCell} from "@/components/ui/${key === "parts" ? "table-parts" : "table"}"`);
      jsx = "<Table><TableBody><TableRow><TableCell>June</TableCell></TableRow></TableBody></Table>";
    }
    if (features) {
      source.push('import {tableModel} from "@/components/ui/table-model"');
      for (const f of features) source.push(`import {${f}} from "@/components/ui/table-${f === "virtualRows" ? "virtual" : f}"`);
      const options = features.map(f => f + ":" + f + "()").join(",");
      jsx = `<Table model={tableModel({rows:data,columns:[{key:"name",header:"Name",cell:r=>r.name${features.includes("sorting") ? ",sortable:true" : ""}}],getRowId:r=>r.id,${options}})} ${key === "virtual" ? "maxHeight={360}" : ""} />`;
    }
    source.push('const data=[{id:"A",name:"June"}]', `createRoot(document.getElementById("root")!).render(${jsx})`);
    return [key, source.join(";\n") + ";"];
  }));
  const native = (search, combined = false) => `import {createRoot} from "react-dom/client";
import "./global.css";
import {Table} from "@/components/ui/table";
import {useTable,tableFeatures,tanStackModel} from "@/components/ui/table-tanstack";
${combined ? 'import {editing} from "@/components/ui/table-editing";import {details} from "@/components/ui/table-details";import {virtualRows} from "@/components/ui/table-virtual";' : ''}
${search ? 'import {globalSearch} from "@/components/ui/table-globalFiltering";import {rowPages} from "@/components/ui/table-pagination";' : ''}
const features=tableFeatures({${search ? '...globalSearch(), ...rowPages()' : ''}});
const data=[{id:"A",name:"June"}], columns=[{accessorKey:"name",header:"Name"}];
function App(){const table=useTable({data,columns,features,getRowId:r=>r.id});return <Table ${combined ? 'maxHeight={360} ' : ''}model={tanStackModel(table${combined ? ', {editing:editing(),details:details(r=>r.id),virtualRows:virtualRows(),columns:{name:{edit:{value:r=>r.name,save:()=>{}}}}}' : ''})} />;}
createRoot(document.getElementById("root")!).render(<App/>);`;
  return { ...basic, engine: native(false), searchPages: native(true), combined: native(true, true) };
}
