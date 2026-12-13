import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { sample } from "@/lib/sample";

interface Project {
  id: string;
  owner: string;
  status: "done" | "active" | "canceled";
  total: number;
}

const rows: Project[] = [
  { id: "WEB", owner: sample({ en: "Olivia Park", ko: "김하늘" }), status: "done", total: 48000 },
  { id: "APP", owner: sample({ en: "Noah Kim", ko: "이도윤" }), status: "active", total: 125500 },
  { id: "DOC", owner: sample({ en: "Emma Lee", ko: "박서연" }), status: "canceled", total: 9900 },
];

const won = (n: number) => sample({ en: `₩${n.toLocaleString("en-US")}`, ko: `${n.toLocaleString("ko-KR")}원` });

const columns = [
  { key: "id", header: sample({ en: "Project", ko: "프로젝트" }), cell: (o: Project) => o.id },
  { key: "owner", header: sample({ en: "Owner", ko: "담당자" }), cell: (o: Project) => o.owner },
  {
    key: "status",
    header: sample({ en: "Status", ko: "상태" }),
    cell: (o: Project) =>
      o.status === "canceled" ? (
        <Badge tone="danger">{sample({ en: "Canceled", ko: "취소" })}</Badge>
      ) : o.status === "active" ? (
        <Badge tone="info">{sample({ en: "In progress", ko: "진행 중" })}</Badge>
      ) : (
        <Badge tone="success">{sample({ en: "Done", ko: "완료" })}</Badge>
      ),
  },
  { key: "total", header: sample({ en: "Total", ko: "합계" }), align: "right" as const, cell: (o: Project) => won(o.total) },
];

export default {
  title: "Data Display/Data Table",
  component: DataTable,
  args: {
    columns,
    rows,
    getRowId: (o: Project) => o.id,
    "aria-label": sample({ en: "Projects", ko: "프로젝트 목록" }),
    labels: sample({ en: undefined, ko: { selectAll: "전체 선택", selectRow: (id: string) => `${id} 선택` } }),
  },
};

export const Default = {};
export const Selectable = { args: { selectable: true, selected: ["APP"] } };
export const Empty = { args: { rows: [], empty: sample({ en: "No projects match these filters", ko: "조건에 맞는 프로젝트가 없어요" }) } };
export const AllSelected = { args: { selectable: true, selected: ["WEB", "APP", "DOC"] } };
