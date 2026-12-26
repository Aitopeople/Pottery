import { ArrowUpRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFormat } from "@/components/ui/pottery-provider";
import { Toggle } from "@/components/ui/toggle";
import type { Format } from "@/lib/format";
import type { GalleryItem } from "../content";
import { GalleryCover } from "./GalleryCover";

export const openLabel = (f: Format, title: string) => f.text({ en: `View details for ${title}`, ko: `${title} 상세 보기` });
export const favoriteLabel = (f: Format, title: string) => f.text({ en: `Favorite ${title}`, ko: `${title} 즐겨찾기` });

interface GalleryCardProps {
  item: GalleryItem;
  favorite: boolean;
  onFavoriteChange: (pressed: boolean) => void;
  onOpen?: (item: GalleryItem) => void;
}

export function GalleryCard({ item, favorite, onFavoriteChange, onOpen }: GalleryCardProps) {
  const f = useFormat();
  const details = <>{f.text({ en: "View details", ko: "상세 보기" })}<ArrowUpRight size={16} aria-hidden /></>;
  const label = openLabel(f, item.title);
  return (
    <Card variant="outlined">
      <GalleryCover item={item} />
      <CardHeader>
        <CardTitle headingLevel={2}><span className="wrap-anywhere">{item.title}</span></CardTitle>
        <CardDescription><span className="wrap-anywhere">{item.category}</span></CardDescription>
      </CardHeader>
      <CardFooter className="mt-auto">
        <Toggle iconOnly className="me-auto" pressed={favorite} onPressedChange={onFavoriteChange} aria-label={favoriteLabel(f, item.title)}>
          <Star size={18} aria-hidden fill={favorite ? "currentColor" : "none"} />
        </Toggle>
        {onOpen ? (
          <Button variant="ghost" aria-label={label} onClick={() => onOpen(item)}>{details}</Button>
        ) : (
          <Dialog>
            <DialogTrigger render={<Button variant="ghost" aria-label={label} />}>{details}</DialogTrigger>
            <DialogContent>
              <DialogTitle><span className="wrap-anywhere">{item.title}</span></DialogTitle>
              <DialogDescription><span className="wrap-anywhere">{item.category}</span></DialogDescription>
              <div className="mt-md"><GalleryCover item={item} /></div>
              <p className="mt-md text-body-sm wrap-anywhere">{item.description}</p>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>{f.text({ en: "Back to gallery", ko: "갤러리로 돌아가기" })}</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardFooter>
    </Card>
  );
}
