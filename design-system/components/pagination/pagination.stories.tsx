import * as React from "react";
import { Pagination } from "@/components/ui/pagination";

function Controlled({ pageCount }: { pageCount: number }) {
  const [page, setPage] = React.useState(3);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />;
}

export default {
  title: "Navigation/Pagination",
  component: Pagination,
};

export const Default = { render: () => <Controlled pageCount={12} /> };
export const FewPages = { render: () => <Controlled pageCount={3} /> };
export const FirstPage = { render: () => <Pagination page={1} pageCount={12} onPageChange={() => {}} /> };
export const LastPage = { render: () => <Pagination page={12} pageCount={12} onPageChange={() => {}} /> };
