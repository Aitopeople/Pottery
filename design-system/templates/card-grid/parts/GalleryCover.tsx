import { useState } from "react";
import { ImageOff } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { VStack } from "@/components/ui/stack";
import { sample } from "@/lib/sample";
import type { GalleryItem } from "../content";
import { Cover } from "./Cover";

function ImageCover({ image }: { image?: GalleryItem["image"] }) {
  const [failed, setFailed] = useState(false);
  if (image?.src && !failed) {
    return <img className="size-full object-cover" src={image.src} alt={image.alt} onError={() => setFailed(true)} />;
  }
  return (
    <VStack gap="xs" align="center" justify="center" className="h-full">
      <ImageOff aria-hidden size={24} />
      <span className="text-body-sm text-fg-subtle">{sample({ en: "No preview", ko: "미리보기 없음" })}</span>
    </VStack>
  );
}

export function GalleryCover({ item }: { item: GalleryItem }) {
  const art = item.cover ?? (!item.image && item.art !== undefined ? <Cover art={item.art} /> : null);
  return (
    <div className="overflow-hidden rounded-md bg-surface-muted">
      <AspectRatio>
        {art != null ? <div className="size-full" aria-hidden>{art}</div> : <ImageCover key={item.image?.src} image={item.image} />}
      </AspectRatio>
    </div>
  );
}
