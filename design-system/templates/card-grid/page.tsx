import { useId, useMemo, useRef, useState } from "react";
import { Star } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Grid } from "@/components/ui/grid";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import type { Format } from "@/lib/format";
import { contentIn, galleryCount, type GalleryContent, type GalleryItem } from "./content";
import { GalleryCard } from "./parts/GalleryCard";

export interface CardGridPageProps {
  content?: GalleryContent;
  status?: "ready" | "loading" | "error";
  onRetry?: () => void;
  /** Pass both props to keep favorites outside this screen. */
  favoriteIds?: readonly string[];
  onFavoriteChange?: (item: GalleryItem, pressed: boolean) => void;
  /** Replace the built-in detail dialog with the host's own destination. */
  onOpen?: (item: GalleryItem) => void;
}

export const searchLabel = (f: Format) => f.text({ en: "Search by title or category", ko: "제목 또는 분야 검색" });
export const favoritesLabel = (f: Format) => f.text({ en: "Favorites only", ko: "즐겨찾기만" });

export function CardGridPage({ content: given, status = "ready", onRetry, favoriteIds, onFavoriteChange, onOpen }: CardGridPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const search = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [local, setLocal] = useState(new Map<string, boolean>());
  const favorites = new Set(favoriteIds ?? content.favorites);
  const isFavorite = (id: string) => favoriteIds ? favorites.has(id) : local.get(id) ?? favorites.has(id);
  const categories = [...new Set(content.items.map(item => item.category).filter(Boolean))];
  const active = categories.includes(category) ? category : "";
  const allCategories = f.text({ en: "All categories", ko: "모든 분야" });
  const needle = query.trim().toLowerCase();
  const matched = content.items.filter(item =>
    (!active || active === item.category)
    && (!onlyFavorites || isFavorite(item.id))
    && [item.title, item.category].some(value => value.toLowerCase().includes(needle)),
  );
  const empty = status === "ready" && !content.items.length;
  const count = galleryCount(f, matched.length);
  function clear() {
    setQuery("");
    setCategory("");
    setOnlyFavorites(false);
    search.current?.focus();
  }
  function change(item: GalleryItem, pressed: boolean) {
    if (favoriteIds === undefined) {
      setLocal(previous => new Map(previous).set(item.id, pressed));
    }
    // The active toggle disappears when removing a card in the favorites view.
    if (!pressed && onlyFavorites) search.current?.focus();
    onFavoriteChange?.(item, pressed);
  }

  return (
    <PageShell scrollbarGutter="stable"
      title={content.title}
      description={<span role="status">{status === "loading" ? f.text({ en: "Loading items…", ko: "목록을 불러오고 있어요…" }) : status === "ready" ? count : ""}</span>}
      filters={!empty && (
        <>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-xs md:w-auto md:grow">
            <Label htmlFor={searchId}>{searchLabel(f)}</Label>
            <div className="min-w-0 grow basis-[12rem]">
              <Input id={searchId} type="search" ref={search} value={query} onChange={event => setQuery(event.target.value)} />
            </div>
          </div>
          {categories.length > 1 && (
            <div className="min-w-0 grow md:grow-0">
              <Select
                aria-label={f.text({ en: "Category", ko: "분야" })}
                placeholder={allCategories}
                className="w-full"
                options={[{ value: "", label: allCategories }, ...categories.map(value => ({ value, label: value }))]}
                value={active}
                onValueChange={value => setCategory(value ?? "")}
              />
            </div>
          )}
          <Toggle pressed={onlyFavorites} onPressedChange={setOnlyFavorites}>
            <Star aria-hidden size={16} fill={onlyFavorites ? "currentColor" : "none"} />
            {favoritesLabel(f)}
          </Toggle>
        </>
      )}
    >
      {status === "error" ? (
        <Alert tone="danger">
          <AlertTitle>{f.text({ en: "Couldn’t load the gallery", ko: "갤러리를 불러오지 못했어요" })}</AlertTitle>
          <AlertDescription>{f.text({ en: "Check your connection and try again.", ko: "네트워크 연결을 확인하고 다시 시도해 주세요." })}</AlertDescription>
          {onRetry && <Button variant="secondary" size="sm" className="mt-xs" onClick={onRetry}>{f.text({ en: "Try again", ko: "다시 시도" })}</Button>}
        </Alert>
      ) : empty ? (
        <Empty headingLevel={2} title={f.text({ en: "This gallery is empty", ko: "아직 갤러리가 비어 있어요" })} />
      ) : status === "ready" && !matched.length ? (
        <Empty headingLevel={2} title={f.text({ en: "No matches", ko: "조건에 맞는 항목이 없어요" })}
          description={onlyFavorites
            ? f.text({ en: "Show all items and use the star to add favorites.", ko: "전체 목록에서 별표를 눌러 즐겨찾기를 추가해 보세요." })
            : f.text({ en: "Try a shorter search or another category.", ko: "검색어를 줄이거나 다른 분야를 선택해 보세요." })}
          action={<Button variant="secondary" onClick={clear}>{f.text({ en: "Show all items", ko: "전체 보기" })}</Button>} />
      ) : (
        <Grid columns={{ base: 1, md: 2, lg: 3 }} gap={{ base: "md", lg: "lg" }} aria-busy={status === "loading"}>
          {status === "loading" ? Array.from({ length: 6 }, (_, i) => (
            <Card variant="outlined" key={i} aria-hidden>
              <AspectRatio><Skeleton className="size-full" /></AspectRatio>
              <CardHeader><Skeleton className="h-(--spacing-lg) w-2/3" /><Skeleton className="h-(--spacing-md) w-1/3" /></CardHeader>
              <Skeleton className="h-control-md w-1/2 self-end" />
            </Card>
          )) : matched.map(item => (
            <GalleryCard key={item.id} item={item} favorite={isFavorite(item.id)}
              onFavoriteChange={pressed => change(item, pressed)} onOpen={onOpen} />
          ))}
        </Grid>
      )}
    </PageShell>
  );
}
