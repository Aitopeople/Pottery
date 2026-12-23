import { useThemeImage } from "@/lib/theme-image";
import { ImageOff } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { useFormat } from "@/components/ui/pottery-provider";
import { VStack } from "@/components/ui/stack";
import type { GalleryItem } from "../content";
import { Cover } from "./Cover";

function ImageCover({ image }: { image?: GalleryItem["image"] }) {
  const f = useFormat();
  const source = useThemeImage(image?.src, image?.darkSrc);
  if (image && source.src) {
    return <img key={source.src} className="size-full object-cover" {...source} alt={image.alt} />;
  }
  return (
    <VStack gap="xs" align="center" justify="center" className="h-full">
      <ImageOff aria-hidden size={24} />
      <span className="text-body-sm text-fg-subtle">{f.text({ en: "No preview", ko: "미리보기 없음" })}</span>
    </VStack>
  );
}

export function GalleryCover({ item }: { item: GalleryItem }) {
  const art = item.cover ?? (!item.image && item.art !== undefined ? <Cover art={item.art} /> : null);
  return (
    <div className="overflow-hidden rounded-md bg-surface-muted">
      <AspectRatio>
        {art != null ? <div className="size-full" aria-hidden>{art}</div> : <ImageCover key={JSON.stringify([item.image?.src, item.image?.darkSrc])} image={item.image} />}
      </AspectRatio>
    </div>
  );
}
