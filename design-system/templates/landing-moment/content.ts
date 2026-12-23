import type { Format } from "@/lib/format";
import type { MomentLandingContent } from "./parts/types";

/** Low water in the example, and the length of one tide. */
const LOW = 14 + 20 / 60;
const TIDE = 12 + 25 / 60;

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): MomentLandingContent => {
  const place = f.text({ en: "Sol Island flats", ko: "솔섬 갯벌" });
  const dark = { label: f.text({ en: "Dark", ko: "어두움" }), tone: "neutral" as const };
  return {
    brand: { label: f.text({ en: "Turn of Tide", ko: "물때" }), href: "/" },
    nav: { label: f.text({ en: "Find my flats", ko: "내 갯벌 찾기" }), href: "/places" },
    // Deep water against dry sand: read outdoors, in the sun, with one hand.
    theme: {
      colors: {
        "--color-surface": "light-dark(#fbf7ef, #0b1112)",
        "--color-surface-subtle": "light-dark(#f2ebdd, #131c1d)",
        "--color-surface-muted": "light-dark(#e6dac3, #2a2820)",
        "--color-primary": "light-dark(#0b5d63, #5cc3c4)",
        "--color-primary-hover": "light-dark(#07474c, #8adcdc)",
        "--color-primary-pressed": "light-dark(#05363a, #a9e8e6)",
        "--color-primary-fg": "light-dark(#0b5d63, #8adcdc)",
        "--color-primary-subtle": "light-dark(#d3ecea, #0d3436)",
        "--color-focus": "light-dark(#0b5d63, #5cc3c4)",
        "--color-graphic-1": "light-dark(#0b5d63, #0a3f44)",
        "--color-graphic-2": "light-dark(#1f8f92, #0f5a5e)",
        "--color-graphic-3": "light-dark(#05393f, #06282c)",
        "--color-graphic-4": "light-dark(#8fd6cf, #3a9a99)",
      },
    },
    hero: {
      title: f.text({ en: "Turn back\nby 1:45", ko: "1시 45분에는\n뭍으로 돌아서세요" }),
      text: f.text({
        en: "The tide at Sol Island turns at 2:20 today. We take off the 35 minutes it takes to walk ashore.",
        ko: "오늘 솔섬 갯벌은 2시 20분부터 물이 들어와요. 걸어 나오는 35분을 빼고 알려 드려요.",
      }),
      action: { label: f.text({ en: "Alert me today", ko: "오늘 알림 받기" }), href: "/alerts" },
    },
    chart: {
      from: LOW - 4,
      to: LOW + 4,
      level: (hour) => 0.5 - 0.42 * Math.cos(((hour - LOW) / TIDE) * 2 * Math.PI),
      marks: [
        { hour: 13.75, time: f.text({ en: "1:45", ko: "1시 45분" }), note: f.text({ en: "Turn back", ko: "돌아설 시각" }) },
        { hour: LOW, time: f.text({ en: "2:20", ko: "2시 20분" }), note: f.text({ en: "Tide turns", ko: "물이 들어와요" }) },
      ],
    },
    scene: {
      steps: [
        { id: "turn", time: f.text({ en: "1:45", ko: "1시 45분" }), title: f.text({ en: "Your phone rings long", ko: "휴대폰이 길게 울려요" }), text: f.text({ en: "It is 35 minutes from the flats to the shore. The alert leaves you time to walk.", ko: "갯벌에서 뭍까지 35분. 걸어 나올 시간을 빼고 알려요." }) },
        { id: "low", time: f.text({ en: "2:20", ko: "2시 20분" }), title: f.text({ en: "The water changes direction", ko: "물이 방향을 바꿔요" }), text: f.text({ en: "The ground under you is still dry, so by eye you notice too late.", ko: "아직 발밑은 말라 있어요. 그래서 눈으로 보면 늦어요." }) },
        { id: "gone", time: f.text({ en: "3:05", ko: "3시 5분" }), title: f.text({ en: "The way you came is gone", ko: "들어온 길이 잠겨요" }), text: f.text({ en: "The channel behind you fills first, not the sea in front.", ko: "먼저 차는 곳은 바다 쪽이 아니라 등 뒤의 갯골이에요." }) },
      ],
      labels: f.text({ en: { here: "You", shore: "Shore", channel: "Channel" }, ko: { here: "내 위치", shore: "뭍", channel: "갯골" } }),
    },
    week: {
      title: f.text({ en: "When to turn back\nthis week", ko: "이번 주, 몇 시에\n나와야 할까요" }),
      text: f.text({ en: "Tides before dawn are marked. Stay off the flats in the dark.", ko: "해 뜨기 전 물때는 따로 표시해요. 어두울 때는 들어가지 않는 편이 안전해요." }),
      days: [
        { id: "thu", day: f.text({ en: "Thu, Dec 24", ko: "12월 24일 목요일" }), place, time: f.text({ en: "1:45 p.m.", ko: "오후 1시 45분" }), tag: { label: f.text({ en: "Today", ko: "오늘" }), tone: "primary" } },
        { id: "fri", day: f.text({ en: "Fri, Dec 25", ko: "12월 25일 금요일" }), place, time: f.text({ en: "2:31 p.m.", ko: "오후 2시 31분" }) },
        { id: "sat", day: f.text({ en: "Sat, Dec 26", ko: "12월 26일 토요일" }), place, time: f.text({ en: "3:18 p.m.", ko: "오후 3시 18분" }) },
        { id: "sun", day: f.text({ en: "Sun, Dec 27", ko: "12월 27일 일요일" }), place, time: f.text({ en: "4:06 p.m.", ko: "오후 4시 6분" }) },
        { id: "mon", day: f.text({ en: "Mon, Dec 28", ko: "12월 28일 월요일" }), place, time: f.text({ en: "4:32 a.m.", ko: "오전 4시 32분" }), tag: dark },
        { id: "tue", day: f.text({ en: "Tue, Dec 29", ko: "12월 29일 화요일" }), place, time: f.text({ en: "5:20 a.m.", ko: "오전 5시 20분" }), tag: dark },
      ],
    },
    closing: {
      title: f.text({ en: "Set the alert\nbefore you walk out", ko: "들어가기 전에\n알림부터 켜 두세요" }),
      text: f.text({ en: "Where a coastguard or a sign says otherwise, follow it first.", ko: "현장의 통제나 안내가 다르면 그쪽을 먼저 따라 주세요." }),
      action: { label: f.text({ en: "Alert me today", ko: "오늘 알림 받기" }), href: "/alerts" },
    },
    footer: {
      note: f.text({ en: "Example tide times. Not for navigation.", ko: "예시로 만든 물때예요. 실제 활동에 쓰지 마세요." }),
      links: [{ label: f.text({ en: "Privacy", ko: "개인정보 처리방침" }), href: "/privacy" }, { label: f.text({ en: "Contact", ko: "문의" }), href: "/contact" }],
    },
  };
};
