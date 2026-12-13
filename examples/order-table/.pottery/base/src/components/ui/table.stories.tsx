import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sample } from "@/lib/sample";

const projects = [
  { id: "WEB", owner: sample({ en: "Olivia Park", ko: "김하늘" }), total: sample({ en: "₩48,000", ko: "48,000원" }) },
  { id: "APP", owner: sample({ en: "Noah Kim", ko: "이도윤" }), total: sample({ en: "₩125,500", ko: "125,500원" }) },
  { id: "DOC", owner: sample({ en: "Emma Lee", ko: "박서연" }), total: sample({ en: "₩9,900", ko: "9,900원" }) },
];

export default {
  title: "Data Display/Table",
  component: Table,
};

export const Default = {
  render: () => (
    <Table>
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
          <TableRow key={o.id} selected={i === 1}>
            <TableCell>{o.id}</TableCell>
            <TableCell>{o.owner}</TableCell>
            <TableCell align="right">{o.total}</TableCell>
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
              <TableCell>{o.id}</TableCell>
              <TableCell>{o.owner}</TableCell>
              <TableCell>{sample({ en: "Dec 7, 09:00", ko: "12월 7일 09:00" })}</TableCell>
              <TableCell>{sample({ en: "Product design", ko: "제품 디자인" })}</TableCell>
              <TableCell>{sample({ en: "Done", ko: "완료" })}</TableCell>
              <TableCell align="right">{o.total}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};
