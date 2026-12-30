// Same interface catalog and synthetic inputs for both skill snapshots.
// Only the selected skill rules change. No records from an installed project enter a prompt.
export const cases = {
  peers: {
    roles: ["card", "stat"],
    ask: "공방의 ‘도착’(7명, 11시 기준)과 ‘이번 달 작업실에서 처음 수업에 참여한 방문객’(135명, 12시 기준)을 그 순서로 비교한다. 두 요약에 이름, 시각, 값, ‘내역’ 동작을 이 순서로 둔다. 나란히 놓이면 같은 정보와 동작의 기준선이 같아야 한다. 좁으면 읽기 순서대로 쌓이고 각 내역을 누르면 해당 이름을 아래에 표시한다.",
  },
  retry: {
    roles: ["input", "label", "alert"],
    ask: "‘인계 문구’ 한 칸과 ‘저장’을 만든다. 초기값은 ‘황토’다. 첫 요청은 약 0.5초 후 실패하고 다음 요청은 같은 지연 후 성공하는 데모다. 처리 중 중복 요청을 막고 실패를 알리고 입력한 내용을 남긴다. ‘다시 시도’로 성공하면 ‘저장됨’과 실제 저장한 문구를 표시한다.",
  },
  ledger: {
    roles: ["table"],
    ask: "검사 기록 세 건을 한 번에 두 건씩 표로 보여준다. 열은 ‘재료’, ‘표본’, ‘질량’ 순서다. 데이터는 [백토,Q1,12g], [유약,Q2,9g], [남해안실험실에서만든초장기보관용청자색안료시험용특수시료,Q3,105g]이다. ‘다음’과 ‘이전’으로 넘어가도 열 경계가 바뀌지 않아야 한다. 한 줄로 읽고 각 행에서 전체 재료명과 ‘검정’ 뒤에 표본을 붙인 세부 내용을 펼쳐 확인하고 닫을 수 있어야 한다.",
  },
  layers: {
    roles: ["dialog", "select"],
    ask: "‘작업 설정’을 누르면 작은 설정 창에서 ‘작업실’ 목록을 열어 ‘북관’ 또는 ‘남관’을 고를 수 있다. 첫 값은 북관이다. Escape를 누르면 열린 목록만 먼저 닫힌다. 다시 누르면 창을 닫고 원래 동작으로 돌아간다. ‘적용’한 결과를 창 밖에 ‘현재 남관’처럼 표시한다.",
  },
  move: {
    roles: ["drag-drop", "card"],
    ask: "‘성형’에는 ‘제비’, ‘솔’, ‘달’ 세 작업이 순서대로, ‘건조’에는 ‘눈’ 한 건이 있다. 보이는 손잡이로 ‘솔’을 같은 단계 맨 앞으로도, 건조 단계로도 옮길 수 있게 해줘. 잡은 한 건만 들리고, 취소하면 순서가 그대로여야 한다. 각 작업에 키보드로도 다른 단계 끝으로 보내는 ‘이동’ 동작을 둔다.",
  },
  panel: {
    roles: ["dialog", "scroll-area", "input", "label"],
    ask: "‘배합 편집’을 누르면 좁고 낮은 창에서도 ‘점토 1’부터 ‘점토 12’까지 순서대로 값을 수정한다. 초깃값은 각각 해당 번호다. 첫머리부터 마지막 ‘적용’까지 키보드와 터치로 닿게 한다. 내부에서 세로로 두 번 스크롤하지 않게 해줘. 적용하면 편집창을 닫고 마지막 값을 ‘마지막 배합 12’처럼 표시한다.",
  },
};

export const catalog = {
  card: 'Card({variant?: "flat"|"filled"|"outlined"|"elevated"}), CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardGroup({columns?: 2|3|4, align?: "independent"|"footer"|"compare"})',
  stat: 'Stat({label: ReactNode, value: number|null, hint?: ReactNode}), StatGroup({label: string})',
  input: 'Input (standard input props)',
  label: 'Label (standard label props)',
  alert: 'Alert({tone?: "danger"}), AlertTitle, AlertDescription',
  table: 'Table with native children (TableHeader, TableBody, TableRow, TableHead, TableCell) or Table({model:tableModel({rows:T[], getRowId:(row:T)=>string, details?:details(render), labels?:{details?:(id:string)=>string}, columns:TableColumn<T>[]}), layout?:"auto"|"fixed"}) with tableModel from table-model and details from table-details, TableColumn<T> = { key:string, header:ReactNode, cell:(row:T)=>ReactNode, width?:number, minWidth?:number, flex?:number, align?:"left"|"right", overflowMode?:"wrap"|"truncate"|"fade" }',
  dialog: 'Dialog({open?:boolean,onOpenChange?:(value:boolean)=>void}), DialogTrigger({render?: ReactElement}), DialogContent({size?: "sm"|"md"|"lg"}), DialogTitle, DialogDescription, DialogFooter, DialogClose({render?: ReactElement})',
  select: 'Select({options:{label:string,value:string}[], value?: string|null, onValueChange?:(value:string|null)=>void, "aria-label"?:string})',
  "drag-drop": 'DragDrop({onMove:(move:DragMove)=>void}), DragMove = {id:string,from:string,to:string,beforeId:string|null}, Sortable({zoneId:string}), Draggable({itemId:string,preview:ReactNode,handleOnly?:boolean}), DragHandle({children:ReactNode})',
  "scroll-area": 'ScrollArea({className?:string,children:ReactNode})',
  stack: 'Stack, HStack, VStack ({gap?:"xs"|"sm"|"md"|"lg",wrap?:boolean})',
  button: 'Button (button props, loading?:boolean, variant?:"primary"|"secondary"|"ghost",size?:"sm"|"md"|"lg")',
};

export function makePrompt(key, rules) {
  const task = cases[key];
  const props = ["button", "stack", ...task.roles].map(name => "@/components/ui/" + name + " — " + catalog[name]);
  return [
    "아래의 작업을 엄격 모드 React 19 TSX 한 파일로 구현한다. 의존성과 아래 API는 이미 설치돼 있다. 인자 없는 default export를 쓴다. 상태는 메모리에만 둔다. react 및 나열된 모듈의 named import만 사용한다. 일반 Tailwind 4 유틸리티와 Pottery 토큰으로 스타일을 작성한다. 색상은 text-fg, text-fg-subtle, bg-surface, border-line, 간격은 xs, sm, md, lg를 쓸 수 있다.",
    task.ask,
    ...props,
    "다음은 적용 대상 Pottery 지침 일부다. 현재 과제는 구현만 평가한다. 도구 실행, 파일 접근, 네트워크, 추가 질문, 설명, 문서 출력 없이 완결된 TSX만 반환한다.",
    ...rules,
  ].join("\n");
}
