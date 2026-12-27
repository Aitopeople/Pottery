export interface SearchKind {
  id: string;
  label: string;
  icon: "folder" | "document" | "task";
}

export interface SearchRecord {
  id: string;
  kind: string;
  title: string;
  path: string;
  summary: string;
}
