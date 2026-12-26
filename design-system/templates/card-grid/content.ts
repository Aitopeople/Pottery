import type { Format } from "@/lib/format";
import type { ReactNode } from "react";

export const galleryCount = (f: Format, n: number) => f.count(n, {
  en: { one: "project", other: "projects" }, ko: { noun: "프로젝트", counter: "개" },
});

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

export interface GalleryContent {
  title: string;
  items: readonly GalleryItem[];
  favorites?: readonly string[];
}

const publishing = (f: Format) => f.text({ en: "Publishing", ko: "출판" });
const events = (f: Format) => f.text({ en: "Events", ko: "행사" });

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): GalleryContent => ({
  title: f.text({ en: "Project gallery", ko: "프로젝트 갤러리" }),
  favorites: ["moss", "tide"],
  items: [
    {
      id: "orbit", art: 0,
      title: f.text({ en: "Orbit rebrand", ko: "Orbit 브랜드 리뉴얼" }),
      category: f.text({ en: "Branding", ko: "브랜딩" }),
      description: f.text({
        en: "A new wordmark for Orbit and a set of circular motifs for the storefront, stationery and packaging.",
        ko: "Orbit의 새 워드마크를 만들고 매장 간판, 문구류, 포장에 두루 쓰는 원형 패턴을 디자인했어요.",
      }),
    },
    {
      id: "moss", art: 1,
      title: f.text({ en: "Moss editorial", ko: "Moss 에디토리얼" }),
      category: publishing(f),
      description: f.text({
        en: "A field guide to urban mosses. Each spread pairs a close-up photograph with a map of the neighborhood where the specimen grew.",
        ko: "도시에서 자라는 이끼를 소개하는 도감이에요. 펼친 면마다 이끼를 가까이 찍은 사진과 발견한 동네의 지도를 나란히 실었어요.",
      }),
    },
    {
      id: "forma", art: 2,
      title: f.text({ en: "Forma Design Week", ko: "Forma 디자인 위크" }),
      category: events(f),
      description: f.text({
        en: "A poster series and venue signs for a week of design talks. Each venue has its own shape so visitors can follow it from the program to the door.",
        ko: "일주일간 열리는 디자인 강연을 위해 포스터와 안내판을 만들었어요. 행사장마다 다른 도형을 써서 프로그램에서 본 도형을 따라 입구까지 갈 수 있어요.",
      }),
    },
    {
      id: "tide", art: 3,
      title: f.text({ en: "Tide audio app", ko: "Tide 오디오 앱" }),
      category: f.text({ en: "Product", ko: "제품" }),
      description: f.text({
        en: "A listening app for coastal field recordings. Listeners can explore the coast on a map and save favorite sounds for offline walks.",
        ko: "해안에서 녹음한 소리를 듣는 앱이에요. 지도를 따라 바닷가를 둘러보고 산책할 때 들을 소리를 기기에 저장할 수 있어요.",
      }),
    },
    {
      id: "bloom", art: 4,
      title: f.text({ en: "Bloom exhibition", ko: "Bloom 전시" }),
      category: events(f),
      description: f.text({
        en: "An exhibition of botanical illustrations arranged by flowering season. The gallery guide folds out into a year-round planting calendar.",
        ko: "꽃이 피는 계절에 맞춰 식물 세밀화를 배치했어요. 전시 안내지를 펼치면 한 해 동안 쓸 수 있는 파종 달력이 돼요.",
      }),
    },
    {
      id: "paper", art: 5,
      title: f.text({ en: "Paper magazine", ko: "Paper 매거진" }),
      category: publishing(f),
      description: f.text({
        en: "A magazine about independent print shops. Each printer chose the stock for their interview so readers can feel the difference between papers.",
        ko: "독립 인쇄소를 소개하는 잡지예요. 각 인쇄소가 인터뷰에 쓸 종이를 직접 골라서 독자가 종이마다 다른 질감을 느낄 수 있어요.",
      }),
    },
  ],
});
