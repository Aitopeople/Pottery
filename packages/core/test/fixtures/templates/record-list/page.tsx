import { PageShell } from "@/components/ui/page-shell";
import { content } from "./content";
import { Table } from "@/components/ui/table";
import { ListToolbar } from "./parts/ListToolbar";

export default function RecordListPage() {
  return (
    <PageShell title="Records" filters={<ListToolbar />}>
      <Table />
    </PageShell>
  );
}
