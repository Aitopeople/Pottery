import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/format";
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
    overflowMode: { options: ["wrap", "truncate", "fade"] },
    layout: { options: ["auto", "fixed"] },
  },
  render: ({ longText, highlightOnHover, ...args }: React.ComponentProps<typeof Table> & { longText: boolean; highlightOnHover: boolean }) => (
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

const action = "min-h-control-sm rounded-sm font-medium whitespace-normal text-primary-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const checkbox = "size-(--spacing-md) shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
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
        <TableCell className="w-px pr-0">
          <label className="flex min-h-control-sm min-w-control-sm items-center justify-center">
            <input
              type="checkbox"
              className={checkbox}
              checked={selected}
              onChange={(event) => setSelected(event.target.checked)}
              aria-label={sample({ en: `Select ${project.name}`, ko: `${project.name} 선택` })}
            />
          </label>
        </TableCell>
        <TableHead scope="row">
          <div className="flex flex-wrap items-center gap-x-sm text-fg">
            {project.name}
            <button
              type="button"
              ref={trigger}
              className={action}
              aria-expanded={expanded}
              aria-controls={detailId}
              aria-label={`${toggleLabel} ${project.name}`}
              onClick={() => (expanded ? collapse() : setExpanded(true))}
            >
              {toggleLabel}
            </button>
          </div>
        </TableHead>
        <TableCell align="right" className="whitespace-nowrap tabular-nums">
          {formatMoney(project.total)}
        </TableCell>
      </TableRow>
      <TableRow id={detailId} hidden={!expanded} className="bg-(--table-tint,var(--color-surface-subtle))">
        <TableCell colSpan={3}>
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
    <div className="space-y-sm">
      <label className="inline-flex min-h-control-sm items-center gap-xs text-body-sm">
        <input type="checkbox" className={checkbox} checked={multipleOnly} onChange={(event) => setMultipleOnly(event.target.checked)} />
        {sample({ en: "Multiple items only", ko: "항목이 2개 이상인 프로젝트만" })}
      </label>
      <Table>
        <TableCaption>{sample({ en: "Budget breakdown", ko: "예산 내역" })}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="pr-0">
              <span className="sr-only">{sample({ en: "Select", ko: "선택" })}</span>
            </TableHead>
            <TableHead scope="col">{sample({ en: "Project", ko: "프로젝트" })}</TableHead>
            <TableHead scope="col" align="right" aria-sort={sort}>
              <button type="button" className={action} onClick={() => setSort(nextSort)}>
                {sample({ en: "Total", ko: "합계" })}
                <span aria-hidden="true"> {sort === "none" ? "↕" : sort === "ascending" ? "↑" : "↓"}</span>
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
    </div>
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

function Directory() {
  const [query, setQuery] = React.useState("");
  const [division, setDivision] = React.useState("");
  const [status, setStatus] = React.useState("");
  const term = query.trim().toLowerCase();
  const rows = employees.filter(p => (!division || p.division === division) && (!status || p.status.label === status) &&
    [p.name, p.email, p.team, p.id, p.job].some(value => value.toLowerCase().includes(term)));
  const title = sample({ ko: "임직원 명부", en: "Employee directory" });
  const search = sample({ ko: "이름, 사번, 팀, 직무, 이메일 검색", en: "Search name, ID, team, role or email" });
  const headers = sample({
    ko: ["임직원", "근무 상태", "사번", "소속", "팀", "직급", "직무", "근무지", "입사일", "고용 형태", "팀장", "이메일", "내선", "좌석", "근무 시간", "프로젝트", "잔여 연차(일)"],
    en: ["Employee", "Work status", "ID", "Division", "Team", "Level", "Role", "Office", "Start date", "Employment", "Team lead", "Email", "Ext.", "Seat", "Hours", "Project", "Leave (days)"],
  });
  const pinned: React.CSSProperties = { position: "sticky", insetInlineStart: 0 };
  return <section className="min-w-0 space-y-sm" aria-label={title}>
    <div className="flex flex-wrap items-center gap-sm">
      <h2 className="text-body-lg font-semibold">{title}</h2>
      <span role="status" className="me-auto text-body-sm tabular-nums text-fg-subtle">
        {sample({ ko: `${rows.length}명 / 전체 ${staff.length}명`, en: `${rows.length} of ${staff.length}` })}
      </span>
      <Input type="search" aria-label={search} placeholder={search} className="min-w-0 basis-60 grow max-w-[21rem]" value={query} onChange={event => setQuery(event.target.value)} />
      <NativeSelect className="w-auto max-w-full" aria-label={headers[3]} value={division} onChange={event => setDivision(event.target.value)}>
        <option value="">{sample({ ko: "모든 소속", en: "All divisions" })}</option>
        {[...new Set(divisions.map(d => d.division))].map(d => <option key={d}>{d}</option>)}
      </NativeSelect>
      <NativeSelect className="w-auto max-w-full" aria-label={headers[1]} value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">{sample({ ko: "모든 상태", en: "All statuses" })}</option>
        {workStates.map(s => <option key={s.label}>{s.label}</option>)}
      </NativeSelect>
    </div>
    <Table aria-label={title} density="compact" surface="outlined" stickyHeader maxHeight="max(15rem, calc(100dvh - 8rem))"
      className="whitespace-nowrap tabular-nums [--table-cell-padding:0.875rem] [--table-cell-padding-y:0.25rem] [--table-head-padding-x:0.875rem]">
      <TableHeader><TableRow>{headers.map((h, i) => <TableHead key={h} scope="col" style={i === 0 ? pinned : undefined}
        align={i === headers.length - 1 ? "right" : "start"}>{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{rows.map(p => <TableRow key={p.id}>
        <TableHead scope="row" style={pinned} className="h-[2.25rem] [--table-tint:var(--color-surface)] border-e border-line-subtle text-body-sm">
          <span className="flex w-max items-center gap-sm">
            <Avatar decorative size="sm" name={p.name} src={p.portrait} className="size-[1.625rem] bg-primary-subtle text-primary-fg" />
            <span className="max-w-[min(10rem,25vw)]">{p.name}</span>
          </span>
        </TableHead>
        <TableCell><Badge tone={p.status.tone} size="sm">{p.status.label}</Badge></TableCell>
        {[p.id, p.division, p.team, p.level, p.job, p.office, p.start, p.contract, p.manager, p.email, p.extension, p.seat, p.hours, p.project]
          .map((value, i) => <TableCell key={headers[i + 2]} className={i === 0 ? "text-fg-subtle" : undefined}>{value}</TableCell>)}
        <TableCell align="right">{p.leave.toFixed(1)}</TableCell>
      </TableRow>)}</TableBody>
    </Table>
    {!rows.length && <p className="py-lg text-center text-body-sm text-fg-subtle">{sample({ ko: "조건에 맞는 임직원이 없습니다.", en: "No matching employees." })}</p>}
  </section>;
}

export const EmployeeDirectory = { tags: ["density-aware"], render: () => <Directory /> };
