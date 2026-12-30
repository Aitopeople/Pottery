import { Sparkline } from "@/components/ui/sparkline";
import { ChevronDown, ChevronUp, Funnel, Pause, Play, Search, Square } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Grid } from "@/components/ui/grid";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Pagination } from "@/components/ui/pagination";
import { SortIcon } from "@/components/ui/table-icons";
import { tanStackModel, tableFeatures, useTable } from "@/components/ui/table-tanstack";
import { aggregationFn_count, type ColumnDef } from "@tanstack/react-table";
import { globalSearch } from "@/components/ui/table-globalFiltering";
import { rowPages } from "@/components/ui/table-pagination";
import { facets } from "@/components/ui/table-faceting";
import { groups } from "@/components/ui/table-grouping";
import { aggregates } from "@/components/ui/table-aggregation";
import { visibleColumns } from "@/components/ui/table-visibility";
import { columnOrder } from "@/components/ui/table-columnOrdering";
import { columnResize } from "@/components/ui/table-resizing";
import { pinnedColumns } from "@/components/ui/table-columnPinning";
import { pinnedRows } from "@/components/ui/table-rowPinning";
import { cellRanges } from "@/components/ui/table-cellSelection";
import { cellSpans } from "@/components/ui/table-cellSpanning";
import { rowSort } from "@/components/ui/table-rowSorting";
import { rowSelect } from "@/components/ui/table-rowSelection";
import { rowExpand } from "@/components/ui/table-rowExpanding";
import { HStack, Stack } from "@/components/ui/stack";
import { Heading, Text } from "@/components/ui/typography";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, type TableMarkupProps } from "@/components/ui/table";
import { tableModel, type TableColumn, type TableMatchingSelection, type TableSort, type ModelOptions } from "@/components/ui/table-model";
import { sorting } from "@/components/ui/table-sorting";
import { selection as rowSelection } from "@/components/ui/table-selection";
import { matching as querySelection } from "@/components/ui/table-matching";
import { ordering } from "@/components/ui/table-ordering";
import { sizing } from "@/components/ui/table-sizing";
import { useTablePreferences } from "@/components/ui/table-preferences";
import { tree } from "@/components/ui/table-tree";
import { details } from "@/components/ui/table-details";
import { expansion } from "@/components/ui/table-expansion";
import { editing } from "@/components/ui/table-editing";
import { virtualRows } from "@/components/ui/table-virtual";
import { feedback } from "@/components/ui/table-feedback";
import { formatDateTime, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

const projects = [
  {
    id: "web",
    name: sample({ en: "Website", ko: "웹사이트" }),
    owner: sample({ en: "Olivia Park", ko: "김하늘" }),
    items: [
      { name: sample({ en: "Research", ko: "리서치" }), amount: 18000 },
      { name: sample({ en: "Design", ko: "디자인" }), amount: 30000 },
    ],
  },
  {
    id: "mobile",
    name: sample({ en: "Mobile app", ko: "모바일 앱" }),
    owner: sample({ en: "Noah Kim", ko: "이도윤" }),
    items: [{ name: sample({ en: "Development", ko: "개발" }), amount: 125500 }],
  },
  {
    id: "guide",
    name: sample({ en: "Guide", ko: "가이드" }),
    owner: sample({ en: "Emma Lee", ko: "박서연" }),
    items: [{ name: sample({ en: "Editing", ko: "편집" }), amount: 9900 }],
  },
].map((project) => ({ ...project, total: project.items.reduce((sum, item) => sum + item.amount, 0) }));

export default {
  title: "Data Display/Table",
  component: Table,
};

export const Default = {
  tags: ["density-aware"],
  args: { layout: "auto", surface: "plain", highlightOnHover: false, density: "regular", overflowMode: "wrap", longText: false },
  argTypes: {
    surface: { options: ["plain", "quiet", "outlined", "inset"] },
    density: { options: ["compact", "regular", "spacious"] },
    overflowMode: { options: ["wrap", "nowrap", "truncate", "fade"] },
    layout: { options: ["auto", "fixed"] },
  },
  render: ({ longText, highlightOnHover, ...args }: TableMarkupProps & { longText: boolean; highlightOnHover: boolean }) => (
    <Table {...args} className={args.layout === "fixed" ? "min-w-[24rem]" : undefined}>
      <TableCaption>{sample({ en: "Project budgets", ko: "프로젝트별 예산" })}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{sample({ en: "Project", ko: "프로젝트" })}</TableHead>
          <TableHead>{sample({ en: "Owner", ko: "담당자" })}</TableHead>
          <TableHead align="right">{sample({ en: "Total", ko: "합계" })}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((o, i) => (
          <TableRow key={o.id} highlightOnHover={highlightOnHover}>
            <TableCell>{longText && i === 0 ? sample({
                en: "Website accessibility and navigation improvements for the next release",
                ko: "다음 버전을 위한 웹사이트 접근성 및 내비게이션 개선 작업",
              }) : o.name}</TableCell>
            <TableCell>{o.owner}</TableCell>
            <TableCell align="right" overflowMode="wrap">{formatMoney(o.total)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

const wideColumns = [
  sample({ en: "Project", ko: "프로젝트" }),
  sample({ en: "Owner", ko: "담당자" }),
  sample({ en: "Last updated", ko: "수정일" }),
  sample({ en: "Team", ko: "팀" }),
  sample({ en: "Status", ko: "상태" }),
  sample({ en: "Total", ko: "합계" }),
];

/** Wider than its container: the container scrolls sideways and takes focus, named by the caption. */
export const Scrollable = {
  render: () => (
    <div className="max-w-[20rem]">
      <Table className="min-w-[40rem]">
        <TableCaption>{sample({ en: "Project details", ko: "프로젝트 상세 정보" })}</TableCaption>
        <TableHeader>
          <TableRow>
            {wideColumns.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((o) => (
            <TableRow key={o.id}>
              <TableCell>{o.name}</TableCell>
              <TableCell>{o.owner}</TableCell>
              <TableCell>{sample({ en: "Dec 7, 09:00", ko: "12월 7일 09:00" })}</TableCell>
              <TableCell>{sample({ en: "Product design", ko: "제품 디자인" })}</TableCell>
              <TableCell>{sample({ en: "In progress", ko: "진행 중" })}</TableCell>
              <TableCell align="right">{formatMoney(o.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};

const action = "inline-flex min-h-control-sm items-center justify-center gap-2xs rounded-sm px-xs text-body-sm font-medium text-fg-subtle hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-focus pointer-coarse:min-h-touch";
const hideItems = sample({ en: "Hide items", ko: "항목 접기" });

// Key this pair by project ID. Sorting moves both rows together. Filtering a project out drops its local state.
function ProjectRows({ project, initiallyOpen }: { project: (typeof projects)[number]; initiallyOpen: boolean }) {
  const [expanded, setExpanded] = React.useState(initiallyOpen);
  const [selected, setSelected] = React.useState(false);
  const detailId = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const toggleLabel = expanded ? hideItems : sample({ en: "Show items", ko: "항목 보기" });

  function collapse() {
    trigger.current?.focus();
    setExpanded(false);
  }

  return (
    <>
      <TableRow selected={selected}>
        <TableCell data-control="" align="center" className="w-[3rem]">
          <div className="flex justify-center">
            <Checkbox checked={selected} onCheckedChange={setSelected}
              aria-label={sample({ en: `Select ${project.name}`, ko: `${project.name} 선택` })} />
          </div>
        </TableCell>
        <TableHead scope="row">
          <div className="flex items-center gap-xs text-fg">
            <button
              type="button"
              ref={trigger}
              className={action + " size-control-sm shrink-0 pointer-coarse:min-w-touch"}
              aria-expanded={expanded}
              aria-controls={detailId}
              aria-label={`${toggleLabel} ${project.name}`}
              onClick={() => (expanded ? collapse() : setExpanded(true))}
            >
              <PotteryIcon name={expanded ? "up" : "down"} glyph={expanded ? ChevronUp : ChevronDown} />
            </button>
            {project.name}
          </div>
        </TableHead>
        <TableCell align="right" className="whitespace-nowrap tabular-nums">
          {formatMoney(project.total)}
        </TableCell>
      </TableRow>
      <TableRow id={detailId} hidden={!expanded} className="bg-(--table-tint,var(--color-surface-subtle))">
        <TableCell colSpan={3} className="ps-[calc(3rem+var(--table-cell-padding))]!">
          <ul className="space-y-xs" aria-label={sample({ en: `Items in ${project.name}`, ko: `${project.name} 항목` })}>
            {project.items.map((item) => (
              <li key={item.name} className="flex flex-wrap justify-between gap-xs">
                <span>{item.name}</span>
                <span className="ml-auto whitespace-nowrap tabular-nums">{formatMoney(item.amount)}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={action}
            onClick={collapse}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                collapse();
              }
            }}
          >
            {hideItems}
          </button>
        </TableCell>
      </TableRow>
    </>
  );
}

function ExpandableProjects({ initialProjectId }: { initialProjectId?: string }) {
  const [multipleOnly, setMultipleOnly] = React.useState(false);
  const [sort, setSort] = React.useState<"none" | "ascending" | "descending">("none");
  const nextSort = sort === "none" ? "descending" : sort === "descending" ? "ascending" : "none";
  const visible = projects.filter((project) => !multipleOnly || project.items.length > 1);
  if (sort !== "none") visible.sort((a, b) => (sort === "ascending" ? a.total - b.total : b.total - a.total));

  return (
    <Stack gap="sm">
      <label className="inline-flex min-h-control-sm items-center gap-xs text-body-sm">
        <Checkbox checked={multipleOnly} onCheckedChange={setMultipleOnly} />
        {sample({ en: "Multiple items only", ko: "항목이 2개 이상인 프로젝트만" })}
      </label>
      <Table>
        <TableCaption>{sample({ en: "Budget breakdown", ko: "예산 내역" })}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" data-control="" align="center" className="w-[3rem]">
              <span className="sr-only">{sample({ en: "Select", ko: "선택" })}</span>
            </TableHead>
            <TableHead scope="col">{sample({ en: "Project", ko: "프로젝트" })}</TableHead>
            <TableHead scope="col" align="right" aria-sort={sort}>
              <button type="button" className={action} onClick={() => setSort(nextSort)}>
                {sample({ en: "Total", ko: "합계" })}
                <SortIcon direction={sort === "none" ? null : sort === "ascending" ? "asc" : "desc"} />
              </button>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((project) => (
            <ProjectRows key={project.id} project={project} initiallyOpen={initialProjectId === project.id} />
          ))}
        </TableBody>
      </Table>
    </Stack>
  );
}

export const Expandable = {
  render: () => <ExpandableProjects />,
  keyboardFlow: () => {
    const project = projects[0].name;
    const show = { role: "button", name: sample({ en: "Show items", ko: "항목 보기" }) + " " + project, expanded: false };
    return [
      { press: "Tab" }, { press: "Tab" }, { expectFocus: { role: "button", name: sample({ en: "Total", ko: "합계" }) } },
      { press: "Tab" }, { expectFocus: { role: "checkbox", name: sample({ en: "Select " + project, ko: project + " 선택" }) } },
      { press: "Tab" }, { expectFocus: show }, { press: "Enter" },
      { expectFocus: { role: "button", name: hideItems + " " + project, expanded: true } },
      { press: "Tab" }, { expectFocus: { role: "button", name: hideItems } },
      { press: "Escape" }, { expectFocus: show },
    ];
  },
};
export const Expanded = { render: () => <ExpandableProjects initialProjectId="web" /> };

// Here the document scrolls vertically. In PageShell use scrollbarGutter="stable" on the shell.
export const Faded = {
  ...Default,
  tags: ["reflow", "narrow"],
  decorators: [(Story: React.ComponentType) => (
    <div className="[html:has(&)]:[scrollbar-gutter:stable]"><Story /></div>
  )],
  args: { ...Default.args, layout: "fixed", overflowMode: "fade", longText: true },
};

// Fictional directory. Keep the images and data local, even in offline previews.
const staffNames = [
  "김서윤 Seoyun.Kim", "이준호 Junho.Lee", "박지민 Jimin.Park", "최현우 Hyunwoo.Choi",
  "정유진 Yujin.Jung", "한도윤 Doyun.Han", "윤지아 Jia.Yoon", "임재현 Jaehyun.Lim",
  "장민서 Minseo.Jang", "오세훈 Sehun.Oh", "신예린 Yerin.Shin", "강민재 Minjae.Kang",
  "류하은 Haeun.Ryu", "조태영 Taeyoung.Cho", "김소율 Soyul.Kim", "이건우 Gunwoo.Lee",
  "차수빈 Subin.Cha", "유현준 Hyunjun.Yoo", "배지윤 Jiyoon.Bae", "손정우 Jungwoo.Son",
  "송다은 Daeun.Song", "이수호 Suho.Lee", "고예지 Yeji.Ko", "나준영 Junyoung.Na",
  "안서현 Seohyun.Ahn", "남도현 Dohyun.Nam", "김지원 Jiwon.Kim", "허민규 Mingyu.Heo",
  "백가영 Gayoung.Baek", "전시우 Siwoo.Jeon", "홍주원 Juwon.Hong", "문채원 Chaewon.Moon",
  "김도영 Doyoung.Kim", "오혜진 Hyejin.Oh", "유승현 Seunghyun.Yoo", "한소희 Sohee.Han",
  "장윤재 Yoonjae.Jang", "임지우 Jiwoo.Lim", "문성민 Sungmin.Moon", "이수연 Suyeon.Lee",
  "강우진 Woojin.Kang", "조하늘 Haneul.Cho", "신준혁 Junhyuk.Shin", "윤서진 Seojin.Yoon",
  "민지호 Jiho.Min", "정다인 Dain.Jung", "송지훈 Jihoon.Song", "최예원 Yewon.Choi",
  "한지수 Jisu.Han", "우태민 Taemin.Woo", "서지안 Jian.Seo", "곽도훈 Dohun.Kwak",
  "윤채린 Chaerin.Yoon", "김성준 Sungjun.Kim", "임유나 Yuna.Lim", "이선우 Sunwoo.Lee",
  "양하린 Harin.Yang", "노정민 Jungmin.Roh", "정은채 Eunchae.Jung", "구현서 Hyunseo.Koo",
  "심가은 Gaeun.Sim", "진시윤 Siyoon.Jin", "권나은 Naeun.Kwon", "하유찬 Yuchan.Ha",
];

function staffPortrait(i: number) {
  if ([2, 6, 9].includes(i % 11)) return undefined;
  const bg = ["#bcded9", "#d2d6fd", "#ece2bd", "#f7cbb8", "#c6dcf8", "#f6cfd6", "#d0e7bc"][i % 7];
  const hair = ["#232336", "#623e33", "#352638", "#1c2935", "#814635"][i % 5];
  const skin = ["#efb18c", "#f6c6a4", "#c98860", "#ffcfab", "#e8a380"][(i * 3) % 5];
  const shirt = ["#305c78", "#634e95", "#276558", "#984335", "#303750", "#904b75", "#264cb6"][(i * 4) % 7];
  const fringe = [
    "M12 28Q8 6 31 6T52 29Q38 24 35 14Q30 24 12 28",
    "M12 28Q7 14 17 11Q18 3 32 6Q50 2 51 22L49 29L44 18Q23 24 17 19Z",
    "M12 29Q8 5 31 5T52 30L45 23L39 23L36 17L34 23H17Z",
    "M13 31Q4 12 28 7Q53 2 51 29L42 16Q36 22 19 22Z",
  ][i % 4];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path fill="${bg}" d="M0 0h64v64H0z"/>
    ${i % 4 === 0 || i % 4 === 2 ? '<rect x="11" y="9" width="42" height="46" rx="17" fill="'+hair+'"/>' : ""}
    <path fill="${shirt}" d="M5 65Q9 47 32 47T59 65"/>
    <g fill="${skin}"><rect x="26" y="38" width="12" height="15" rx="5"/>
    <circle cx="15" cy="30" r="4"/><circle cx="49" cy="30" r="4"/><ellipse cx="32" cy="28" rx="17" ry="19"/></g>
    <path d="${fringe}" fill="${hair}"/><circle cx="25" cy="29" r="1.8"/><circle cx="39" cy="29" r="1.8"/>
    <path d="M28 37q4 4 8 0" fill="none" stroke="#773f37" stroke-linecap="round" stroke-width="2"/>
    ${i % 3 === 1 ? '<g stroke="#383449" stroke-width="2" fill="none"><circle cx="24" cy="30" r="6"/><circle cx="40" cy="30" r="6"/><path d="M30 29h4"/></g>' : ""}
  </svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

const staff = staffNames.map((entry, i) => {
  const [ko, login] = entry.split(" ");
  return { name: sample({ ko, en: login.replace(".", " ") }), email: login.toLowerCase() + "@maru.example",
    id: "M" + (1032 + i * 7), portrait: staffPortrait(i) };
});

const divisions = [
  ["제품본부", "Product", "서비스기획팀", "Planning", "프로덕트 매니저", "Product manager"],
  ["기술본부", "Engineering", "플랫폼팀", "Platform", "백엔드 개발자", "Backend engineer"],
  ["디자인실", "Design", "제품디자인팀", "Product design", "프로덕트 디자이너", "Product designer"],
  ["경영지원본부", "Operations", "인재문화팀", "People", "인사 담당자", "HR specialist"],
  ["사업본부", "Business", "파트너십팀", "Partnerships", "사업 개발자", "Business developer"],
  ["기술본부", "Engineering", "웹개발팀", "Web", "프론트엔드 개발자", "Frontend engineer"],
  ["마케팅실", "Marketing", "브랜드팀", "Brand", "브랜드 마케터", "Brand marketer"],
  ["데이터실", "Data", "분석팀", "Analytics", "데이터 분석가", "Data analyst"],
].map(([ko, en, team, teamEn, job, jobEn]) => ({
  division: sample({ ko, en }), team: sample({ ko: team, en: teamEn }), job: sample({ ko: job, en: jobEn }),
}));
const workStates = [
  { label: sample({ ko: "출근", en: "On site" }), tone: "success" },
  { label: sample({ ko: "재택", en: "Remote" }), tone: "info" },
  { label: sample({ ko: "휴가", en: "On leave" }), tone: "warning" },
  { label: sample({ ko: "출장", en: "Business trip" }), tone: "primary" },
] as const;
const employees = staff.map((person, i) => {
  const teamIndex = i % divisions.length;
  const teamSize = staff.length / divisions.length;
  const leadIndex = (teamIndex * 3) % teamSize;
  const rank = (Math.floor(i / divisions.length) + teamSize - leadIndex) % teamSize;
  const leader = staff[leadIndex * divisions.length + teamIndex];
  const status = workStates[[0, 1, 0, 0, 2, 1, 3, 0, 1, 0, 0, 3, 1][i % 13]];
  const level = sample({ ko: ["팀장", "책임", "선임", "매니저", "사원"], en: ["Lead", "Principal", "Senior", "Manager", "Associate"] })[Math.ceil(rank / 2)];
  const office = sample({ ko: ["서울", "판교", "부산"], en: ["Seoul", "Pangyo", "Busan"] })[[0, 1, 0, 2, 0][i % 5]];
  const contract = rank === 7 && i % 3 === 0 ? sample({ ko: "계약직", en: "Fixed term" }) : sample({ ko: "정규직", en: "Permanent" });
  const start = `${2016 + rank + i % 3}-${String(i * 7 % 12 + 1).padStart(2, "0")}-${String(i * 3 % 27 + 1).padStart(2, "0")}`;
  return { ...person, ...divisions[teamIndex], status, level, office, contract, start, manager: rank ? leader.name : "—",
    extension: 2100 + i, seat: `${3 + teamIndex}F-${String(1 + rank).padStart(2, "0")}`, hours: ["09–18", "10–19", "08–17"][i % 3],
    leave: (i * 7 % 26 + 4) / 2, project: ["Orbit", "Canvas", "Studio", "Bridge", "Atlas"][i % 5] };
});

type Employee = (typeof employees)[number];

const directoryFeatures = tableFeatures({
  ...globalSearch(), ...facets(), ...rowPages(), ...rowSelect(), ...rowSort(), ...pinnedColumns(),
});

function Directory() {
  const title = sample({ ko: "임직원 명부", en: "Employee directory" });
  const search = sample({ ko: "이름, 사번, 팀, 직무, 이메일 검색", en: "Search name, ID, team, role or email" });
  const headers = React.useMemo(() => sample({
    ko: ["임직원", "근무 상태", "사번", "소속", "팀", "직급", "직무", "근무지", "입사일", "고용 형태", "팀장", "이메일", "내선", "좌석", "근무 시간", "프로젝트", "잔여 연차(일)"],
    en: ["Employee", "Work status", "ID", "Division", "Team", "Level", "Role", "Office", "Start date", "Employment", "Team lead", "Email", "Ext.", "Seat", "Hours", "Project", "Leave (days)"],
  }), []);
  const columns = React.useMemo<ColumnDef<typeof directoryFeatures, Employee>[]>(() => {
    const fields = ["name", "status", "id", "division", "team", "level", "job", "office", "start",
      "contract", "manager", "email", "extension", "seat", "hours", "project", "leave"] as const;
    const sizes = [164, 120, 92, 128, 128, 100, 172, 100, 128, 128, 128, 264, 88, 88, 128, 128, 144];
    return [
      { id: "select", size: 48,
        header: ({ table }) => <Checkbox aria-label={sample({ ko: "현재 페이지 선택", en: "Select page" })}
          checked={table.getIsAllPageRowsSelected()} indeterminate={table.getIsSomePageRowsSelected()}
          onCheckedChange={checked => table.toggleAllPageRowsSelected(checked)} />,
        cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={checked => row.toggleSelected(checked)}
          aria-label={sample({ ko: row.original.name + " 선택", en: "Select " + row.original.name })} /> },
      ...fields.map((key, index): ColumnDef<typeof directoryFeatures, Employee> => ({
        id: key, header: headers[index], size: sizes[index], sortDescFirst: key === "start" || key === "leave",
        accessorFn: p => key === "status" ? p.status.label : p[key],
        enableGlobalFilter: ["name", "id", "team", "job", "email"].includes(key),
        filterFn: "equals",
        cell: ({ row }) => {
          const p = row.original;
          if (key === "name") return <HStack gap="sm"><Avatar decorative size="sm" name={p.name} src={p.portrait} /><span>{p.name}</span></HStack>;
          if (key === "status") return <Badge tone={p.status.tone} size="sm">{p.status.label}</Badge>;
          if (key === "leave") return <HStack justify="end">{p.leave.toFixed(1)}</HStack>;
          return p[key];
        },
      })),
    ];
  }, [headers]);
  const table = useTable({ features: directoryFeatures, data: employees, columns, getRowId: p => p.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 20 }, columnPinning: { start: ["select", "name"], end: [] } },
  });
  const count = table.getRowCount();
  const [tool, setTool] = React.useState<"search" | "filters">();
  const searchButton = React.useRef<HTMLButtonElement>(null);
  const filterButton = React.useRef<HTMLButtonElement>(null);
  const panel = React.useId();
  const searchTitle = sample({ ko: "임직원 검색", en: "Search employees" });
  const filterTitle = sample({ ko: "필터", en: "Filters" });
  const query = String(table.state.globalFilter ?? "");
  const filtered = ["division", "status"].map(key => table.getColumn(key)!.getFilterValue()).filter(Boolean);
  const summary = [tool !== "search" && query, ...(tool !== "filters" ? filtered : [])].filter(Boolean).join(" · ");
  const filter = (key: "division" | "status", label: string, all: string, choices: string[]) => {
    const column = table.getColumn(key)!;
    const counts = column.getFacetedUniqueValues();
    return <NativeSelect aria-label={label} value={String(column.getFilterValue() ?? "")}
      onChange={event => { column.setFilterValue(event.target.value || undefined); table.setPageIndex(0); }}>
      <option value="">{all}</option>
      {choices.map(value => <option key={value} value={value}>{value} ({counts.get(value) ?? 0})</option>)}
    </NativeSelect>;
  };
  return <section aria-label={title}>
    <Stack gap="sm">
      <HStack justify="between" gap="xs" wrap>
        <HStack wrap gap="sm">
          <Heading size="sm">{title}</Heading>
          <Text role="status" size="sm" tone="subtle">
            {count === staff.length ? sample({ ko: `${count}명`, en: `${count} people` })
              : sample({ ko: `${count}명 / 전체 ${staff.length}명`, en: `${count} of ${staff.length}` })}
          </Text>
        </HStack>
        <HStack gap="xs">
          <Button iconOnly targetSize="touch" variant="ghost" ref={searchButton} aria-label={searchTitle} title={searchTitle}
            aria-expanded={tool === "search"} aria-controls={tool === "search" ? panel : undefined}
            onClick={() => setTool(tool === "search" ? undefined : "search")}><PotteryIcon name="search" size="lg" glyph={Search} /></Button>
          <Button iconOnly targetSize="touch" variant="ghost" ref={filterButton} aria-label={filterTitle} title={filterTitle}
            aria-expanded={tool === "filters"} aria-controls={tool === "filters" ? panel : undefined}
            onClick={() => setTool(tool === "filters" ? undefined : "filters")}><PotteryIcon name="filter" size="lg" glyph={Funnel} /></Button>
        </HStack>
      </HStack>
      {tool && <div id={panel} onKeyDown={event => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        setTool(undefined);
        (tool === "search" ? searchButton : filterButton).current?.focus();
      }}>
        {tool === "search" ? <Input type="search" autoFocus aria-label={search} placeholder={search} value={query}
          onChange={event => { table.setGlobalFilter(event.target.value); table.setPageIndex(0); }} />
          : <Grid columns={{ base: 1, md: 2 }} gap="sm">
            {filter("division", headers[3], sample({ ko: "모든 소속", en: "All divisions" }), [...new Set(divisions.map(d => d.division))])}
            {filter("status", headers[1], sample({ ko: "모든 상태", en: "All statuses" }), workStates.map(s => s.label))}
          </Grid>}
      </div>}
      {(query || filtered.length > 0) && <HStack gap="sm" wrap>
        {summary && <Text size="sm" tone="subtle">{summary}</Text>}
        <Button size="sm" variant="ghost" onClick={() => {
          table.setGlobalFilter(""); table.resetColumnFilters(); table.setPageIndex(0);
          (tool === "filters" ? filterButton : searchButton).current?.focus();
        }}>{sample({ ko: "조건 초기화", en: "Clear all" })}</Button>
      </HStack>}
      {count ? <>
        <Table model={tanStackModel(table)} aria-label={title} density="compact" surface="outlined"
          stickyHeader maxHeight="max(15rem, calc(100dvh - 12rem))" />
        {table.getPageCount() > 1 && <Pagination page={table.state.pagination.pageIndex + 1} pageCount={table.getPageCount()}
          onPageChange={page => table.setPageIndex(page - 1)} />}
      </> : <Text role="status" size="sm" tone="subtle">{sample({ ko: "조건에 맞는 임직원이 없습니다.", en: "No matching employees." })}</Text>}
    </Stack>
  </section>;
}

export const EmployeeDirectory = { tags: ["density-aware"], render: () => <Directory /> };

const hoursRows = [
  { id: "a", team: divisions[0].team, name: staff[0].name, hours: 12 },
  { id: "b", team: divisions[0].team, name: staff[8].name, hours: 6 },
  { id: "c", team: divisions[1].team, name: staff[1].name, hours: 9 },
  { id: "d", team: divisions[1].team, name: staff[9].name, hours: 5 },
];
const hoursFields = {
  data: hoursRows, getRowId: (row: typeof hoursRows[number]) => row.id,
  columns: [
    { accessorKey: "team", header: sample({ ko: "팀", en: "Team" }) },
    { accessorKey: "name", header: sample({ ko: "담당자", en: "Assignee" }) },
    { accessorKey: "hours", header: sample({ ko: "작업 시간", en: "Hours" }) },
  ],
};
const combinedFeatures = tableFeatures({ ...globalSearch(), ...rowSort() });
const timesheets = Array.from({ length: 1000 }, (_, i) => {
  const person = staff[i % staff.length]!;
  return { id: "T-" + (1001 + i), name: person.name, email: person.email,
    team: divisions[i % divisions.length]!.team, hours: (i * 7) % 40 + 1 };
});
const timesheetColumns = [{ accessorKey: "id", header: sample({ ko: "기록 번호", en: "Entry" }) }, ...hoursFields.columns];

function Timesheets() {
  const [data, setData] = React.useState(timesheets);
  const engine = useTable({ features: combinedFeatures, data, columns: timesheetColumns, getRowId: r => r.id });
  const search = sample({ ko: "기록 번호, 팀, 담당자 검색", en: "Search by entry, team or assignee" });
  const count = engine.getRowModel().rows.length;
  return <Stack gap="sm">
    <Input type="search" aria-label={search} placeholder={search} value={String(engine.state.globalFilter ?? "")}
      onChange={event => engine.setGlobalFilter(event.target.value)} />
    <Text role="status" size="sm" tone="subtle">{sample({ ko: `전체 ${data.length}건 중 ${count}건`, en: `${count} of ${data.length} entries` })}</Text>
    <Table aria-label={sample({ ko: "주간 작업 시간", en: "Weekly timesheets" })} stickyHeader maxHeight={360} surface="outlined"
      model={tanStackModel(engine, {
        virtualRows: virtualRows(), editing: editing(),
        feedback: feedback({ empty: sample({ ko: "검색 결과가 없습니다.", en: "No matching entries." }) }),
        details: details<typeof timesheets[number]>(row => row.email, "viewport"),
        expansion: expansion<typeof timesheets[number]>({ defaultValue: ["T-1001"] }),
        columns: { hours: { align: "end", edit: {
          inputMode: "numeric", value: row => String(row.hours),
          validate: value => /^\d+$/.test(value) && Number(value) <= 168 ? undefined
            : sample({ ko: "0부터 168까지 정수로 입력하세요.", en: "Enter a whole number from 0 to 168." }),
          save: (row, value) => setData(items => items.map(item => item.id === row.id ? { ...item, hours: Number(value) } : item)),
        } } },
      })} />
  </Stack>;
}
export const ComposedRecords = { tags: ["density-aware"], render: () => <Timesheets /> };

const summaryFeatures = tableFeatures({ ...groups(), ...aggregates(), ...rowExpand() });
const summaryColumns: ColumnDef<typeof summaryFeatures, typeof hoursRows[number]>[] = [
  { ...hoursFields.columns[0], cell: ({ row }) => row.getIsGrouped()
    ? <Button size="sm" variant="ghost" aria-expanded={row.getIsExpanded()} onClick={() => row.toggleExpanded()}>
      {row.getIsExpanded() ? "−" : "+"} {row.getValue<string>("team")}
    </Button> : null },
  { ...hoursFields.columns[1], aggregationFn: aggregationFn_count,
    aggregatedCell: ({ getValue }) => sample({ ko: getValue<number>() + "명", en: getValue<number>() + " people" }) },
  { ...hoursFields.columns[2], aggregationFn: "sum" },
];
function TeamSummary() {
  const table = useTable({ ...hoursFields, columns: summaryColumns, features: summaryFeatures,
    initialState: { grouping: ["team"] } });
  return <Stack gap="sm">
    <HStack wrap gap="sm">
      <Button size="sm" variant="secondary" onClick={() => table.toggleAllRowsExpanded()}>
        {table.getIsAllRowsExpanded() ? sample({ ko: "모두 접기", en: "Collapse all" }) : sample({ ko: "모두 펼치기", en: "Expand all" })}
      </Button>
      <Text size="sm">{sample({ ko: "전체 작업 시간", en: "Total hours" })} {table.getColumn("hours")!.getAggregationValue<number>()}</Text>
    </HStack>
    <Table model={tanStackModel(table)} aria-label={sample({ ko: "팀별 작업 시간", en: "Team hours" })} />
  </Stack>;
}

const controlFeatures = tableFeatures({ ...visibleColumns(), ...columnOrder(), ...pinnedColumns(), ...columnResize() });
function ColumnSettings() {
  const table = useTable({ ...hoursFields, features: controlFeatures, columnResizeMode: "onChange",
    defaultColumn: { minSize: 100, size: 172, maxSize: 400 } });
  const team = table.getColumn("team")!;
  const person = table.getColumn("name")!;
  return <Stack gap="sm">
    <HStack wrap gap="xs">
      <Button size="sm" variant="secondary" aria-pressed={team.getIsVisible()} onClick={() => team.toggleVisibility()}>
        {sample({ ko: "팀 표시", en: "Show team" })}
      </Button>
      <Button size="sm" variant="secondary" aria-pressed={!!person.getIsPinned()} onClick={() => person.pin(person.getIsPinned() ? false : "start")}>
        {sample({ ko: "담당자 고정", en: "Pin assignee" })}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => table.setColumnOrder(old => old.length ? [] : ["hours", "team", "name"])}>
        {sample({ ko: "열 순서 전환", en: "Switch order" })}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => table.resetColumnSizing()}>
        {sample({ ko: "너비 초기화", en: "Reset widths" })}
      </Button>
    </HStack>
    <Table aria-label={sample({ ko: "열 설정", en: "Column settings" })} model={tanStackModel(table)} />
  </Stack>;
}

const rangeFeatures = tableFeatures(cellRanges());
function RangeSelection() {
  const table = useTable({ ...hoursFields, features: rangeFeatures });
  const count = table.getSelectedCellCount();
  return <Stack gap="sm">
    <Text role="status" size="sm">{sample({ ko: `셀 ${count}개 선택 · Shift와 방향키로 범위 선택`, en: `${count} cells selected · Extend with Shift and arrow keys` })}</Text>
    <Table aria-label={sample({ ko: "셀 선택", en: "Cell selection" })} model={tanStackModel(table)} />
  </Stack>;
}

const mergeFeatures = tableFeatures(cellSpans());
const mergeColumns = hoursFields.columns.map(c => ({ ...c, spanRows: c.accessorKey === "team" }));
function MergedTeams() {
  const table = useTable({ ...hoursFields, columns: mergeColumns, features: mergeFeatures });
  return <Table aria-label={sample({ ko: "팀별 작업 내역", en: "Work by team" })} model={tanStackModel(table)} />;
}

const longTeams = Array.from({ length: 10000 }, (_, i) => ({
  ...timesheets[i % timesheets.length]!, id: "T-" + (10001 + i),
  team: divisions[Math.floor(i / 2500)]!.team,
}));
const longColumns = timesheetColumns.map(col => ({ ...col, spanRows: col.accessorKey === "team" }));
function LongTeams() {
  const table = useTable({ features: mergeFeatures, data: longTeams, columns: longColumns, getRowId: r => r.id });
  return <Table aria-label={sample({ ko: "팀별 작업 기록 1만 건", en: "10,000 entries by team" })}
    stickyHeader maxHeight={360} model={tanStackModel(table, { virtualRows: virtualRows() })} />;
}
export const WindowedMerges = { render: () => <LongTeams /> };

const policyFeatures = tableFeatures({ ...pinnedRows(), ...rowSelect(), ...rowSort() });
const policyColumns: ColumnDef<typeof policyFeatures, typeof hoursRows[number]>[] = [
  { id: "select", header: sample({ ko: "선택", en: "Select" }),
    cell: ({ row }) => <Checkbox checked={row.getIsSelected()} aria-label={sample({ ko: row.original.name + " 선택", en: "Select " + row.original.name })}
      onCheckedChange={next => row.toggleSelected(next)} /> },
  ...hoursFields.columns,
  { id: "pin", header: sample({ ko: "상단 고정", en: "Pin to top" }),
    cell: ({ row }) => {
      const pinned = row.getIsPinned();
      const action = pinned ? sample({ ko: "고정 해제", en: "Unpin" }) : sample({ ko: "고정", en: "Pin" });
      return <Button size="sm" variant="ghost" aria-label={action + " · " + row.original.name}
        onClick={() => row.pin(pinned ? false : "top")}>{action}</Button>;
    } },
];
function SelectionPolicy() {
  const [multiple, setMultiple] = React.useState(false);
  const table = useTable({ ...hoursFields, features: policyFeatures, columns: policyColumns,
    enableMultiRowSelection: multiple, enableSortingRemoval: false,
    initialState: { rowPinning: { top: ["b"], bottom: [] } } });
  const title = sample({ ko: "행 고정과 선택", en: "Pin and select rows" });
  return <Stack gap="sm">
    <HStack gap="sm">
      <Button size="sm" variant="secondary" aria-pressed={multiple}
        onClick={() => { table.resetRowSelection(); setMultiple(!multiple); }}>
        {sample({ ko: "다중 선택", en: "Multiple selection" })}
      </Button>
      <Text size="sm" role="status">{sample({ ko: "선택한 행", en: "Selected rows" })} {table.getSelectedRowIds().length}</Text>
    </HStack>
    <Table model={tanStackModel(table)} aria-label={title} stickyHeader maxHeight={210} />
  </Stack>;
}

export const TeamTotals = { render: () => <TeamSummary /> };
export const ColumnControls = { render: () => <ColumnSettings /> };
export const CellRanges = { render: () => <RangeSelection /> };
export const MergedCells = { render: () => <MergedTeams /> };
export const PinnedRecords = { render: () => <SelectionPolicy /> };

interface Task {
  id: string;
  assignee: string;
  status: "done" | "active" | "blocked";
  total: number;
}

const rows: Task[] = [
  { id: "TASK-0012", assignee: sample({ en: "Olivia Park", ko: "김하늘" }), status: "done", total: 12 },
  { id: "TASK-0013", assignee: sample({ en: "Noah Kim", ko: "이도윤" }), status: "active", total: 25 },
  { id: "TASK-0014", assignee: sample({ en: "Emma Lee", ko: "박서연" }), status: "blocked", total: 6 },
];

const columns: TableColumn<Task>[] = [
  { key: "id", className: "group-data-[layout=auto]/table:whitespace-nowrap", header: sample({ en: "Task", ko: "작업 번호" }), cell: (task: Task) => task.id },
  { key: "assignee", className: "group-data-[layout=auto]/table:min-w-[8rem]", header: sample({ en: "Assignee", ko: "담당자" }), cell: (task: Task) => task.assignee },
  {
    key: "status",
    className: "group-data-[layout=auto]/table:min-w-[8.5rem]",
    header: sample({ en: "Status", ko: "상태" }),
    cell: (task: Task) =>
      task.status === "blocked" ? (
        <Badge tone="danger">{sample({ en: "Blocked", ko: "진행 불가" })}</Badge>
      ) : task.status === "active" ? (
        <Badge tone="info">{sample({ en: "In progress", ko: "진행 중" })}</Badge>
      ) : (
        <Badge tone="success">{sample({ en: "Done", ko: "완료" })}</Badge>
      ),
  },
  { key: "total", header: sample({ en: "Total hours", ko: "총 작업 시간" }), align: "right", cell: (task: Task) => task.total },
];

const recordArgs = {
  surface: "plain" as const, highlightOnHover: false, density: "regular" as const, overflowMode: "wrap" as const, selectable: false, loading: false,
  columns,
  rows,
  getRowId: (task: Task) => task.id,
  "aria-label": sample({ en: "Tasks", ko: "작업 목록" }),
  labels: sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택` } }),
};

type TaskArgs<T> = Omit<TableMarkupProps, "children"> & Pick<ModelOptions<T>, "rows" | "columns" | "getRowId" | "labels" | "highlightOnHover"> & {
  selectable?: boolean; defaultSelected?: string[]; defaultSort?: TableSort;
  loading?: boolean; empty?: React.ReactNode;
};

function renderTasks<T>({ rows, columns, getRowId, selectable, defaultSelected, defaultSort,
  loading, empty, labels, highlightOnHover, ...root }: TaskArgs<T>) {
  return <Table {...root} model={tableModel({
    rows, columns, getRowId, labels, highlightOnHover,
    sorting: columns.some(col => col.sortable) ? sorting({ defaultValue: defaultSort && [defaultSort] }) : undefined,
    selection: selectable ? rowSelection({ defaultValue: defaultSelected }) : undefined,
    feedback: loading || empty ? feedback({ loading, empty }) : undefined,
  })} />;
}

export const Records = {
  tags: ["density-aware"],
  argTypes: { rowCount: { options: ["0", "1", "3"] } },
  args: { ...recordArgs, rowCount: "3", longText: false, layout: "auto" },
  render: ({ rowCount, longText, ...args }: TaskArgs<Task> & {
    children?: never;
    rowCount: string;
    longText: boolean;
  }) => renderTasks({
    ...args, empty: sample({ en: "No tasks", ko: "작업이 없어요" }),
    rows: args.rows.slice(0, Number(rowCount)).map((row, i) => longText && i === 0
      ? { ...row, assignee: sample({ en: "Alexandra Park and the international research group", ko: "박하늘 · 글로벌 제품 접근성 연구와 사용 경험 개선 담당" }) }
      : row),
  }),
};
export const Selectable = {
  render: renderTasks, args: { ...recordArgs, selectable: true, defaultSelected: ["TASK-0013"] },
  keyboardFlow: () => {
    const all = { role: "checkbox", name: sample({ en: "Select all rows", ko: "전체 선택" }) };
    const row = { role: "checkbox", name: sample({ en: "Select TASK-0012", ko: "TASK-0012 선택" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...all, checked: "mixed" } },
      { press: "Space" }, { expectFocus: { ...all, checked: true } },
      { press: "Tab" }, { expectFocus: { ...row, checked: true } },
      { press: "Space" }, { expectFocus: { ...row, checked: false } },
      { press: "Shift+Tab" }, { expectFocus: { ...all, checked: "mixed" } },
    ];
  },
};
export const Empty = { render: renderTasks, args: { ...recordArgs, rows: [], empty: sample({ en: "No tasks match these filters", ko: "조건에 맞는 작업이 없어요" }) } };
export const AllSelected = { render: renderTasks, args: { ...recordArgs, selectable: true, defaultSelected: ["TASK-0012", "TASK-0013", "TASK-0014"] } };

/* The sortable examples include the last update time for each task. */

interface UpdatedTask extends Task {
  updatedAt: Date;
}

const updated: UpdatedTask[] = [
  { ...rows[0], updatedAt: new Date(2026, 11, 7, 9, 12) },
  { ...rows[1], updatedAt: new Date(2026, 11, 8, 14, 3) },
  { ...rows[2], updatedAt: new Date(2026, 11, 6, 21, 40) },
  { id: "TASK-0015", assignee: sample({ en: "Liam Choi", ko: "최지우" }), status: "done", total: 108, updatedAt: new Date(2026, 11, 8, 8, 55) },
];

const sortableColumns: TableColumn<UpdatedTask>[] = [
  { ...columns[0], sortable: true },
  { key: "updatedAt", header: sample({ en: "Updated", ko: "수정 일시" }), cell: (task) => formatDateTime(task.updatedAt), sortable: true, sortFirst: "desc" },
  { ...columns[1], sortable: true },
  columns[2],
  { ...columns[3], sortable: true, sortFirst: "desc" },
];

const sortArgs = { columns: sortableColumns, rows: updated, getRowId: (task: UpdatedTask) => task.id };
const loadingLabels = () => sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택`, loading: "행을 불러오는 중" } });

/** Client mode: the first press on Updated or Total hours sorts newest or largest first. */
export const Sortable = { render: renderTasks, args: { ...recordArgs, ...sortArgs } };

/** Most recently updated first, indicated by the arrow and `aria-sort`. */
export const Sorted = { render: renderTasks, args: { ...recordArgs, ...sortArgs, defaultSort: { key: "updatedAt", direction: "desc" } } };

/** Pressing Total hours shows the task with the most hours first. */
export const SortByTotal = {
  render: renderTasks, args: { ...recordArgs, ...sortArgs, defaultSort: { key: "total", direction: "desc" } },
};

/**
 * Rows on their way: skeleton rows hold the table's size, as many as the rows shown before, so nothing
 * jumps when the next page arrives.
 */
export const Loading = { render: renderTasks, args: { ...recordArgs, ...sortArgs, selectable: true, loading: true, labels: loadingLabels() } };

/** The first load, before any rows: five skeleton rows, never the empty message. */
export const LoadingFirstPage = { render: renderTasks, args: { ...recordArgs, ...sortArgs, rows: [], loading: true, labels: loadingLabels() } };

/** A stand-in for a server: answers a sort after a moment, with the rows sorted on its side. */
function sortOnServer(sort: TableSort | null): Promise<UpdatedTask[]> {
  const key = sort?.key as keyof UpdatedTask | undefined;
  const sorted = !sort || !key ? updated : [...updated].sort((a, b) => (a[key]! < b[key]! ? -1 : a[key]! > b[key]! ? 1 : 0) * (sort.direction === "asc" ? 1 : -1));
  return new Promise((resolve) => setTimeout(() => resolve(sorted), 600));
}

function ServerTable({ pending = false }: { pending?: boolean }) {
  const [sort, setSort] = React.useState<TableSort | null>({ key: pending ? "total" : "updatedAt", direction: "desc" });
  const [shown, setShown] = React.useState<UpdatedTask[]>(() => [...updated].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()));
  const [loading, setLoading] = React.useState(pending);
  const change = (next: TableSort | null) => {
    setSort(next);
    setLoading(true);
    void sortOnServer(next).then((result) => {
      setShown(result);
      setLoading(false);
    });
  };
  return (
    <Table
      aria-label={sample({ en: "Tasks", ko: "작업 목록" })}
      model={tableModel({
        columns: sortableColumns, rows: shown, getRowId: task => task.id,
        sorting: sorting({ mode: "server", value: sort ? [sort] : [], onChange: keys => change(keys[0] ?? null) }),
        feedback: feedback({ loading }), labels: loadingLabels(),
      })}
    />
  );
}

/** Server mode: `sort` is controlled and the rows arrive sorted. Pressing a header requests the new sort and shows skeleton rows meanwhile. */
export const Server = { render: () => <ServerTable /> };

/** The header shows the new sort while the server loads the rows. */
export const ServerSortPending = { render: () => <ServerTable pending /> };

function AdjustableTable() {
  const [show, setShow] = React.useState(true);
  const [widths, change] = React.useState<Record<string, number>>({});
  return (
    <Stack gap="sm">
      <label className="inline-flex min-h-control-sm items-center gap-xs self-start text-body-sm">
        <Checkbox checked={show} onCheckedChange={setShow} /> {sample({ en: "Show status", ko: "상태 열 표시" })}
      </label>
      <Table
        aria-label={sample({ en: "Tasks", ko: "작업 목록" })}
        layout="fixed" stickyHeader maxHeight="12rem"
        model={tableModel<Task>({
          sizing: sizing({ value: widths, onChange: change }), sorting: sorting(),
          columns: columns.map(col => ({
            ...col, hidden: col.key === "status" && !show,
            minWidth: col.key === "assignee" ? 144 : col.key === "status" ? 196 : 132,
            sticky: col.key === "id" ? "start" : undefined, sortable: col.key === "total",
            resizable: col.key !== "status", overflowMode: col.key === "assignee" ? "fade" : "wrap",
          })),
          rows: rows.map((row, i) => i ? row : { ...row, assignee: row.assignee + sample({ en: " · Accessibility and internationalization", ko: " · 접근성 및 다국어 지원 담당" }) }),
          getRowId: row => row.id,
          details: details<Task>(row => <Text size="sm">{sample({
            ko: `검토 메모 · ${row.id}의 변경 내역을 확인한 후 담당자에게 전달하세요.`,
            en: `Review note · Send the change log for ${row.id} to the assignee after review.`,
          })}</Text>, "viewport"),
          labels: sample({ en: undefined, ko: { resize: (label: string) => label + " 너비 조절", details: (id: string) => id + " 추가 정보" } }),
        })}
      />
    </Stack>
  );
}

export const Adjustable = { tags: ["reflow", "narrow", "short", "density-aware"], render: () => <AdjustableTable /> };
export const Fixed = { render: renderTasks, args: { ...recordArgs, layout: "fixed", overflowMode: "truncate" }, tags: ["density-aware"] };

type RunState = "running" | "paused" | "stopped";
type Job = { id: string; name: string; owner: string; state: RunState; history: number[] };
const jobs: Job[] = [
  { id: "J-218", name: sample({ en: "Order sync", ko: "주문 동기화" }), owner: rows[0]!.assignee, state: "running", history: [24, 39, 34, 55, 48, 69, 72, 86] },
  { id: "J-221", name: sample({ en: "Search index", ko: "검색 색인 갱신" }), owner: rows[1]!.assignee, state: "paused", history: [70, 66, 74, 52, 61, 48, 34, 45] },
  { id: "J-224", name: sample({ en: "Daily report", ko: "일일 보고서 생성" }), owner: rows[2]!.assignee, state: "stopped", history: [12, 23, 19, 37, 20, 24, 13, 9] },
  { id: "J-230", name: sample({ en: "Image resize", ko: "상품 이미지 변환" }), owner: rows[1]!.assignee, state: "running", history: [76, 63, 46, 73, 85, 79, 92, 94] },
  { id: "J-232", name: sample({ en: "Stock audit", ko: "재고 대조" }), owner: rows[2]!.assignee, state: "running", history: [21, 24, 33, 36, 34, 46, 35, 51] },
  { id: "J-241", name: sample({ en: "Email delivery", ko: "메일 발송" }), owner: rows[0]!.assignee, state: "paused", history: [34, 28, 48, 32, 61, 45, 68, 58] },
];
const states = {
  running: { label: sample({ en: "Running", ko: "실행 중" }), tone: "success" },
  paused: { label: sample({ en: "Paused", ko: "일시정지" }), tone: "warning" },
  stopped: { label: sample({ en: "Stopped", ko: "정지" }), tone: "neutral" },
} as const;
const historyLabel = sample({ en: "Last 8 runs", ko: "최근 8회 처리량" });
const lastCount = (job: Job) => job.history.at(-1)!;

function Throughput({ job }: { job: Job }) {
  return <HStack gap="sm" justify="between">
    <Sparkline values={job.history} domain={[0, 100]}
      aria-label={`${job.name} · ${historyLabel} · ${job.history.join(", ")}`} />
    <span>{lastCount(job)}</span>
  </HStack>;
}

function JobQueue() {
  const [items, setItems] = React.useState(jobs);
  const [selection, setSelection] = React.useState<string[]>([]);
  const run = sample({ en: "Run", ko: "실행" });
  const pause = sample({ en: "Pause", ko: "일시정지" });
  const stop = sample({ en: "Stop", ko: "정지" });
  const title = sample({ en: "Scheduled jobs", ko: "예약 작업" });
  const change = (ids: string[], state: RunState) => {
    setItems(current => current.map(job => ids.includes(job.id) ? { ...job, state } : job));
  };
  const fields: TableColumn<Job>[] = [
    { key: "name", header: sample({ en: "Job", ko: "작업명" }), minWidth: 164, sticky: "start", sortable: true, cell: job => job.name },
    { key: "owner", header: sample({ en: "Owner", ko: "담당자" }), minWidth: 164, sortable: true,
      cell: job => <HStack gap="xs"><Avatar decorative name={job.owner} size="sm" /><span>{job.owner}</span></HStack> },
    { key: "state", header: sample({ en: "Status", ko: "상태" }), width: 122, sortable: true,
      sortValue: job => states[job.state].label,
      cell: job => <Badge size="sm" tone={states[job.state].tone}>{states[job.state].label}</Badge> },
    { key: "history", header: sample({ en: "Latest count", ko: "최근 처리량" }), minWidth: 186,
      sortable: true, sortFirst: "desc", sortValue: lastCount, cell: job => <Throughput job={job} /> },
    { key: "actions", header: sample({ en: "Controls", ko: "작업 제어" }), sticky: "end", control: true, align: "center", width: 128,
      cell: job => {
        const running = job.state === "running";
        const action = running ? pause : job.state === "paused" ? sample({ en: "Resume", ko: "재개" }) : run;
        return <HStack gap="xs" justify="center">
          <Button size="sm" variant="ghost" iconOnly aria-label={`${job.name} · ${action}`} title={action}
            onClick={() => change([job.id], running ? "paused" : "running")}>
            {running ? <PotteryIcon name="pause" glyph={Pause} filled /> : <PotteryIcon name="play" glyph={Play} filled />}
          </Button>
          <Button size="sm" variant="ghost" iconOnly aria-label={`${job.name} · ${stop}`} title={stop}
            disabled={job.state === "stopped"} focusableWhenDisabled onClick={() => change([job.id], "stopped")}>
            <PotteryIcon name="stop" glyph={Square} filled />
          </Button>
        </HStack>;
      } },
  ];
  const nameOf = (id: string) => jobs.find(job => job.id === id)?.name ?? id;
  const picked = items.filter(job => selection.includes(job.id));
  return <Stack gap="sm">
    <HStack justify="between" wrap gap="sm">
      <Heading size="sm">{title}</Heading>
      <HStack wrap gap="xs">
        <Text role="status" size="sm" tone="subtle">{sample({ en: `${picked.length} selected`, ko: `${picked.length}개 선택` })}</Text>
        <Button variant="secondary" size="sm" disabled={!picked.some(job => job.state !== "running")} focusableWhenDisabled
          onClick={() => change(selection, "running")}>{sample({ en: "Run selected", ko: "선택 실행" })}</Button>
        <Button variant="secondary" size="sm" disabled={!picked.some(job => job.state === "running")} focusableWhenDisabled
          onClick={() => change(picked.filter(job => job.state === "running").map(job => job.id), "paused")}>{sample({ en: "Pause selected", ko: "선택 일시정지" })}</Button>
      </HStack>
    </HStack>
    <Table aria-label={title} stickyHeader maxHeight="32rem"
      model={tableModel<Job>({
        rows: items, columns: fields, getRowId: job => job.id,
        sorting: sorting(), selection: rowSelection({ value: selection, onChange: setSelection }),
        labels: {
          selectRow: id => sample({ ko: `${nameOf(id)} 선택`, en: `Select ${nameOf(id)}` }),
          details: id => sample({ ko: `${nameOf(id)} 상세 정보`, en: `Details for ${nameOf(id)}` }),
        },
        details: details<Job>(job => <Stack gap="xs">
          <Text size="sm" tone="subtle">{job.id} · {historyLabel}</Text>
          <Text size="sm">{job.history.join(" → ")}</Text>
        </Stack>, "viewport"),
      })} />
  </Stack>;
}

export const JobControls = { render: () => <JobQueue /> };

type Track = { id: string; name: string; owner: string; hours: number; children?: Track[] };

function ProjectPlan({ draft }: { draft?: string }) {
  const title = sample({ ko: "프로젝트별 작업 시간", en: "Project hours" });
  const names = sample({ ko: ["웹사이트 개편", "메인 화면", "상품 탐색", "브랜드 영상", "촬영", "편집"],
    en: ["Site refresh", "Home page", "Product discovery", "Brand film", "Production", "Editing"] });
  const [hours, setHours] = React.useState([0, 12, 20, 0, 24, 8]);
  const record = (i: number): Track => ({
    id: `P-0${i + 1}`, name: names[i]!, owner: rows[i % 3]!.assignee, hours: hours[i]!,
  });
  const projects: Track[] = [0, 3].map(i => {
    const children = [record(i + 1), record(i + 2)];
    return { ...record(i), children, hours: children.reduce((sum, child) => sum + child.hours, 0) };
  });
  const prefs = useTablePreferences("pottery.preview.project-hours.v1");
  const fields: TableColumn<Track>[] = [
    { key: "name", header: sample({ ko: "작업", en: "Work" }), cell: r => r.children ? <strong>{r.name}</strong> : r.name, sortable: true, resizable: true, minWidth: 212 },
    { key: "owner", header: sample({ ko: "담당자", en: "Owner" }), sortable: true, resizable: true, minWidth: 190,
      cell: r => <HStack gap="xs"><Avatar decorative size="sm" name={r.owner} />{r.owner}</HStack> },
    { key: "hours", header: sample({ ko: "배정 시간", en: "Hours" }), sortable: true, sortFirst: "desc", minWidth: 228,
      align: "end", cell: r => r.hours, edit: {
        defaultDraft: r => r.id === "P-03" ? draft : undefined,
        canEdit: r => !r.children, inputMode: "numeric", value: r => String(r.hours),
        validate: v => /^\d{1,3}$/.test(v) ? undefined : sample({ ko: "0~999 사이 정수를 입력하세요.", en: "Enter a whole number from 0 to 999." }),
        save: (r, value) => setHours(prev => prev.map((h, i) => record(i).id === r.id ? Number(value) : h)),
      } },
  ];
  return <Stack gap="sm">
    <HStack justify="between" wrap gap="sm">
      <Heading size="sm">{title}</Heading>
      <Button variant="secondary" size="sm" onClick={prefs.reset}>{sample({ ko: "열 설정 초기화", en: "Reset columns" })}</Button>
    </HStack>
    <Table aria-label={title} model={tableModel<Track>({
      columns: fields, rows: projects, getRowId: r => r.id,
      tree: tree(r => r.children), expansion: expansion({ defaultValue: ["P-01", "P-04"] }),
      ordering: ordering(prefs.order), sizing: sizing(prefs.widths), editing: editing(), selection: rowSelection(),
      sorting: sorting({ multiple: true, defaultValue: [{ key: "hours", direction: "desc" }, { key: "name", direction: "asc" }] }),
    })} />
  </Stack>;
}

export const ProjectHours = { render: () => <ProjectPlan /> };

export const InlineHours = { render: () => <ProjectPlan draft="20" /> };
export const InvalidHours = { render: () => <ProjectPlan draft="1200" /> };

function ActivityLog({ open = false }: { open?: boolean }) {
  const title = sample({ ko: "처리 기록 10,000건", en: "10,000 activity records" });
  const data = React.useMemo(() => Array.from({ length: 10000 }, (_, i) => ({
    ...rows[i % 3]!, id: `RUN-${String(i + 1).padStart(5, "0")}`, total: (i * 31) % 120,
  })), []);
  const fields = React.useMemo(() => columns.map((field, i) => ({
    ...field, sortable: i !== 2, minWidth: i === 2 ? 172 : 144,
  })), []);
  return <Stack gap="sm">
    <Heading size="sm">{title}</Heading>
    <Table aria-label={title} maxHeight={360} stickyHeader model={tableModel({
      columns: fields, rows: data, getRowId: r => r.id,
      details: details<Task>(row => <Text size="sm">{sample({
        ko: `처리 경로 · ${row.id} → ${row.status === "blocked" ? "수동 검토" : "자동 처리"}`,
        en: `Processing route · ${row.id} → ${row.status === "blocked" ? "Manual review" : "Automatic processing"}`,
      })}</Text>, "viewport"),
      expansion: expansion({ defaultValue: open ? ["RUN-00001"] : [] }),
      virtualRows: virtualRows(), selection: rowSelection(), sorting: sorting(),
    })} />
  </Stack>;
}

export const WindowedRows = { render: () => <ActivityLog /> };
export const WindowedDetails = { render: () => <ActivityLog open /> };

function SearchResults() {
  const title = sample({ ko: "검색 결과 126건", en: "126 matching tasks" });
  const [page, setPage] = React.useState(0);
  const [matching, setMatching] = React.useState<TableMatchingSelection>();
  const [selected, setSelected] = React.useState<string[]>([]);
  const queryKey = "demo:all-tasks";
  const count = matching ? 126 - matching.excluded.length : selected.length;
  const records = rows.map((r, i) => ({ ...r, id: `TASK-${String(page * 3 + i + 1).padStart(4, "0")}` }));
  return <Stack gap="sm">
    <HStack justify="between" wrap gap="sm">
      <Heading size="sm">{title}</Heading>
      <Button size="sm" variant="secondary" onClick={() => {
        setSelected([]);
        setMatching(matching ? undefined : { queryKey, excluded: [] });
      }}>{matching ? sample({ ko: "전체 선택 해제", en: "Clear selection" }) : sample({ ko: "검색 결과 126건 모두 선택", en: "Select all 126 results" })}</Button>
    </HStack>
    <Table aria-label={title} model={tableModel({
      columns, rows: records, getRowId: r => r.id, selection: rowSelection({
        value: selected, onChange: setSelected, matching: querySelection({ queryKey, value: matching, onChange: setMatching }),
      }),
    })} />
    <HStack justify="between" wrap gap="xs">
      <span role="status">{sample({ ko: `${count}건 선택`, en: `${count} selected` })}</span>
      <HStack gap="xs">
        <Button size="sm" variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}>{sample({ ko: "이전", en: "Previous" })}</Button>
        <span>{page + 1} / 42</span>
        <Button size="sm" variant="secondary" disabled={page === 41} onClick={() => setPage(page + 1)}>{sample({ ko: "다음", en: "Next" })}</Button>
      </HStack>
    </HStack>
  </Stack>;
}

export const MatchingResults = { render: () => <SearchResults /> };

/** Hand-written grouped headers and a merged footer using the same record engine. */
export const GroupedRecords = {
  render: () => (
    <Table model={tableModel<Task>({
      rows, columns: columns.map(col => ({ ...col, sortable: col.key === "total", sortFirst: "desc" })),
      getRowId: r => r.id, selection: rowSelection(), sorting: sorting({ defaultValue: [{ key: "total", direction: "desc" }] }),
    })}>
      {model => {
        const desc = model.sorts[0]?.direction === "desc";
        const picked = model.rows.filter(item => item.selected);
        return <>
          <TableCaption>{sample({ ko: "담당자별 작업 시간", en: "Hours by assignee" })}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead rowSpan={2}>{sample({ ko: "선택", en: "Select" })}</TableHead>
              <TableHead colSpan={2} scope="colgroup">{sample({ ko: "배정 정보", en: "Assignment" })}</TableHead>
              <TableHead rowSpan={2} align="end" aria-sort={model.sorts.length ? desc ? "descending" : "ascending" : undefined}>
                <Button variant="ghost" size="sm" onClick={() => model.toggleSort("total")}>
                  {columns[3]!.header} <SortIcon direction={model.sorts.length ? desc ? "desc" : "asc" : null} />
                </Button>
              </TableHead>
            </TableRow>
            <TableRow><TableHead>{columns[1]!.header}</TableHead><TableHead>{columns[2]!.header}</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {model.rows.map(({ row, id, selected, canSelect, toggleSelected }) => (
              <TableRow key={id} selected={selected}>
                <TableCell><Checkbox checked={selected} disabled={!canSelect} onCheckedChange={toggleSelected}
                  aria-label={sample({ ko: `${row.assignee} 선택`, en: `Select ${row.assignee}` })} /></TableCell>
                <TableCell className={columns[1]!.className}>{row.assignee}</TableCell>
                <TableCell className={columns[2]!.className}>{columns[2]!.cell(row)}</TableCell>
                <TableCell align="end">{row.total}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <tfoot><TableRow>
            <TableHead scope="row" colSpan={3}>{sample({ ko: "선택한 작업 시간 합계", en: "Selected hours" })}</TableHead>
            <TableCell align="end">{picked.reduce((sum, item) => sum + item.row.total, 0)}</TableCell>
          </TableRow></tfoot>
        </>;
      }}
    </Table>
  ),
};
