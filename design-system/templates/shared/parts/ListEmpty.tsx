import type * as React from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { useFormat } from "@/components/ui/pottery-provider";

export type ListEmptyProps =
  /** Nothing has been made yet: say what this list will hold, and offer the first one. */
  | { kind: "first-use"; title: string; description: string; action: React.ReactNode }
  /** Records exist, but the search and filter match none: repeat what was searched, and offer a way back. */
  | { kind: "no-results"; query: string; filtered: boolean; onClear: () => void };

const MAX_SHOWN = 40;

/**
 * The list's empty state, in place of the table: the message has room, and no column headers sit over
 * nothing. Its heading is an h2, under the page's h1.
 */
export function ListEmpty(props: ListEmptyProps) {
  const f = useFormat();
  if (props.kind === "first-use") {
    return <Empty headingLevel={2} title={props.title} description={props.description} action={props.action} />;
  }
  const { filtered, onClear } = props;
  // A pasted paragraph would push the heading off a narrow screen; the full text stays in the search box.
  const query = props.query.trim();
  const q = query.length > MAX_SHOWN ? `${query.slice(0, MAX_SHOWN)}…` : query;
  return (
    <Empty
      headingLevel={2}
      title={
        q
          ? f.text({ en: `No results for '${q}'`, ko: `'${q}' 검색 결과가 없어요` })
          : f.text({ en: "Nothing matches this filter", ko: "이 필터에 맞는 항목이 없어요" })
      }
      description={
        q && filtered
          ? f.text({ en: "Check the spelling, try fewer words, or clear the filter.", ko: "맞춤법을 확인하거나, 검색어를 줄이거나, 필터를 지워 보세요." })
          : q
            ? f.text({ en: "Check the spelling or try fewer words.", ko: "맞춤법을 확인하거나 검색어를 줄여 보세요." })
            : f.text({ en: "Choose another filter to see more.", ko: "다른 필터를 고르면 더 볼 수 있어요." })
      }
      action={
        <Button variant="secondary" onClick={onClear}>
          {q && filtered ? f.text({ en: "Clear search and filter", ko: "검색어와 필터 지우기" }) : q ? f.text({ en: "Clear search", ko: "검색어 지우기" }) : f.text({ en: "Clear filter", ko: "필터 지우기" })}
        </Button>
      }
    />
  );
}
