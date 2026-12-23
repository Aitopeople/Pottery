import type { Format } from "@/lib/format";
import type { EventLandingContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): EventLandingContent => ({
  brand: { label: f.text({ en: "Twotone Press", ko: "두색 인쇄소" }), href: "/" },
  nav: { label: f.text({ en: "Find us", ko: "오시는 길" }), href: "/visit" },
  // Ink on white paper. The scheme is held, because paper does not turn dark.
  theme: {
    scheme: "light",
    colors: {
      "--color-surface": "#ffffff",
      "--color-surface-subtle": "#f3efe8",
      "--color-fg": "#16130f",
      "--color-fg-subtle": "#57514a",
      "--color-line": "#cfc8bd",
      "--color-line-subtle": "#e4dfd6",
      "--color-line-strong": "#847c71",
      "--color-primary": "#16130f",
      "--color-primary-hover": "#3a342c",
      "--color-primary-pressed": "#57514a",
      "--color-primary-fg": "#2f4bb8",
      "--color-on-primary": "#ffffff",
      "--color-focus": "#2f4bb8",
      "--color-graphic-1": "#3d5fdc",
      "--color-graphic-5": "#ff5583",
    },
  },
  hero: {
    title: f.text({ en: "Two inks,\nthree colors", ko: "잉크는 둘,\n나오는 색은 셋" }),
    text: f.text({ en: "One Saturday. Split your drawing into two plates and take home 50 posters.", ko: "토요일 하루, 내 그림을 두 판으로 나눠 포스터 50장을 찍어 가세요." }),
    action: { label: f.text({ en: "Save a seat for January 9", ko: "1월 9일 자리 잡기" }), href: "/book" },
  },
  details: [
    { term: f.text({ en: "Date", ko: "날짜" }), value: f.text({ en: "Saturday, January 9, 10 a.m. to 5 p.m.", ko: "1월 9일 토요일, 오전 10시~오후 5시" }) },
    { term: f.text({ en: "Place", ko: "장소" }), value: f.text({ en: "Twotone Press, ground floor", ko: "망원동 두색 인쇄소 1층" }) },
    { term: f.text({ en: "Price", ko: "참가비" }), value: f.text({ en: `${f.money(68000)}, paper and ink included`, ko: `${f.money(68000)}, 종이와 잉크 포함` }) },
  ],
  steps: [
    { id: "first", label: f.text({ en: "First plate", ko: "첫 판" }), title: f.text({ en: "Print the pink alone", ko: "분홍 하나로 찍어요" }), text: f.text({ en: "Bring your picture as two layers. The first goes on the pink drum.", ko: "그림을 두 장으로 나눠 가져오세요. 첫 장은 분홍 드럼에 올려요." }), second: 0, slip: 22 },
    { id: "second", label: f.text({ en: "Second plate", ko: "둘째 판" }), title: f.text({ en: "Lay blue on the same sheet", ko: "같은 종이에 파랑을 얹어요" }), text: f.text({ en: "Each time the paper goes back in, it lands about a millimeter off. That is the charm of a risograph.", ko: "종이를 다시 넣을 때마다 1밀리쯤 어긋나요. 그 어긋남이 리소의 맛이에요." }), second: 1, slip: 22 },
    { id: "overlap", label: f.text({ en: "Where they meet", ko: "겹친 곳" }), title: f.text({ en: "A purple nobody loaded", ko: "없던 보라가 나와요" }), text: f.text({ en: "There is no purple ink. It appears only where the two colors meet.", ko: "보라 잉크는 쓰지 않았어요. 두 색이 만난 자리에서만 생겨요." }), second: 1, slip: 5 },
  ],
  day: {
    title: f.text({ en: "From a drawing\nto a stack of 50", ko: "그림 한 장이\n포스터 50장이 되기까지" }),
    text: f.text({ en: "No printing experience needed. A phone drawing works too.", ko: "인쇄를 해 본 적 없어도 괜찮아요. 휴대폰으로 그린 그림도 돼요." }),
    plan: [
      { time: "10:00", title: f.text({ en: "Split the picture", ko: "그림 나누기" }), text: f.text({ en: "Choose what goes pink and what goes blue.", ko: "분홍으로 찍을 곳과 파랑으로 찍을 곳을 정해요." }) },
      { time: "12:00", title: f.text({ en: "Lunch while the plates burn", ko: "판을 굽는 동안 점심" }), text: f.text({ en: "We eat together. Tell us what you cannot have.", ko: "같이 먹어요. 못 먹는 음식은 미리 알려 주세요." }) },
      { time: "13:30", title: f.text({ en: "Print both plates", ko: "두 판 찍기" }), text: f.text({ en: "Everyone runs the machine for their own 50 sheets.", ko: "내 포스터 50장은 내가 직접 기계를 돌려 찍어요." }) },
      { time: "16:00", title: f.text({ en: "Dry and trim", ko: "말리고 자르기" }), text: f.text({ en: "Soy ink stays wet for an hour. Coffee is on us.", ko: "콩기름 잉크는 한 시간쯤 말려야 해요. 그동안 커피를 내려 드려요." }) },
    ],
  },
  closing: {
    title: f.text({ en: "Bring one picture\non January 9", ko: "1월 9일,\n그림 한 장만 들고 오세요" }),
    text: f.text({ en: "Can’t make it? Cancel by January 6 for a full refund.", ko: "못 오게 되면 1월 6일까지 전액 돌려드려요." }),
    action: { label: f.text({ en: "Save a seat for January 9", ko: "1월 9일 자리 잡기" }), href: "/book" },
  },
  footer: {
    note: f.text({ en: "Twotone Press, risograph workshop", ko: "두색 인쇄소, 리소그래프 작업실" }),
    links: [{ label: f.text({ en: "Privacy", ko: "개인정보 처리방침" }), href: "/privacy" }, { label: f.text({ en: "Contact", ko: "문의" }), href: "/contact" }],
  },
});
