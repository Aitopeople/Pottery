import { useState } from "react";
import { sample } from "@/lib/sample";
import { content } from "./content";
import { CardGridPage, favoritesLabel, searchLabel } from "./page";
import { favoriteLabel, openLabel } from "./parts/GalleryCard";

export default { title: "Templates/Card grid", component: CardGridPage, args: { content } };

const [first, ...rest] = content.items;
const retry = () => sample({ en: "Try again", ko: "다시 시도" });

function RetryExample() {
  const [failed, setFailed] = useState(true);
  return <CardGridPage status={failed ? "error" : "ready"} onRetry={() => setFailed(false)} />;
}

export const Default = {};
export const Loading = { args: { status: "loading" } };
export const EmptyFirstUse = { args: { content: { ...content, items: [] } } };
export const ErrorRetry = { render: () => <RetryExample /> };
export const Recovered = { ...ErrorRetry, flow: () => [{ click: { role: "button", name: retry() } }] };
export const NoResults = first ? {
  flow: () => [{ fill: { label: searchLabel(), value: sample({ en: "Unpublished", ko: "미공개" }) } }],
} : {};
export const Favorites = first ? {
  args: { content: { ...content, favorites: [] } },
  flow: () => [
    { click: { role: "button", name: favoriteLabel(first.title) } },
    { click: { role: "button", name: favoritesLabel() } },
    { waitFor: { role: "heading", name: first.title } },
  ],
} : {};
export const Detail = first ? {
  flow: () => [
    { click: { role: "button", name: openLabel(first.title) } },
    { waitFor: { role: "dialog", name: first.title } },
  ],
} : {};
export const MissingCover = first ? {
  args: { content: { ...content, items: [{ ...first, art: undefined, cover: undefined, image: undefined }, ...rest] } },
} : {};
export const LongText = first ? {
  args: { content: { ...content, items: [{ ...first, title: sample({
    en: "International Design Archive for Independent Publishers and Bookbinders",
    ko: "독립출판사와수제책제본가를위한국제디자인자료보관소",
  }) }, ...rest] } },
} : {};
