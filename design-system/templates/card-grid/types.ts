import type { ReactNode } from "react";

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  description: string;
  /** Decorative content that fits a 16:9 frame. */
  cover?: ReactNode;
  image?: { src: string; darkSrc?: string; alt: string };
  /** Index into the example artwork. */
  art?: number;
}
