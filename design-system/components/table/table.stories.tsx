import * as React from "react";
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
