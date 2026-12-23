import type { Format } from "@/lib/format";
import type { OutputLandingContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): OutputLandingContent => ({
  brand: { label: f.text({ en: "Proofsheet", ko: "반죽표" }), href: "/" },
  nav: { label: f.text({ en: "Try it free", ko: "무료로 써 보기" }), href: "/start" },
  // Butter and crust: the sheet is read at 3 a.m. from a few steps away.
  theme: {
    colors: {
      "--color-surface": "light-dark(#ffe9a8, #1d1706)",
      "--color-surface-subtle": "light-dark(#ffdf85, #2a210a)",
      "--color-surface-raised": "light-dark(#fffaf0, #2a210a)",
      "--color-surface-muted": "light-dark(#fff0c4, #3a2e10)",
      "--color-fg": "light-dark(#2b1a08, #fff3d1)",
      "--color-fg-subtle": "light-dark(#6a5023, #d8c28a)",
      "--color-line-subtle": "light-dark(#f0dca0, #463813)",
      "--color-line": "light-dark(#e3c56c, #5a4818)",
      "--color-line-strong": "light-dark(#8a6a2c, #b39a5c)",
      "--color-line-interactive": "light-dark(#6b3b00, #ffd766)",
      "--color-primary": "light-dark(#2b1a08, #ffd766)",
      "--color-primary-hover": "light-dark(#47300f, #ffe9a8)",
      "--color-primary-pressed": "light-dark(#5c4015, #fff3d1)",
      "--color-primary-subtle": "light-dark(#ffe9a8, #4a3a10)",
      "--color-on-primary": "light-dark(#fffaf0, #1d1706)",
      "--color-focus": "light-dark(#6b3b00, #ffd766)",
    },
  },
  hero: {
    title: f.text({ en: { before: "Tomorrow:\n", after: " salt rolls" }, ko: { before: "내일 소금빵은\n", after: "개 구우세요" } }),
    text: f.text({
      en: "A work sheet you can read at 3 a.m. with dough on your hands. Pin it to the wall and read it from a few steps away.",
      ko: "새벽 세 시, 반죽 묻은 손으로도 읽히는 작업표예요. 벽에 붙여 두고 몇 걸음 떨어져서 보세요.",
    }),
    action: { label: f.text({ en: "See my bakery’s numbers", ko: "우리 빵집 수량 보기" }), href: "/start" },
  },
  sheet: {
    title: f.text({ en: "Friday, January 8", ko: "1월 8일 금요일" }),
    note: f.text({ en: "First dough at 3:10 a.m.", ko: "첫 반죽 오전 3시 10분" }),
    columns: f.text({ en: { name: "Bread", start: "Start", quantity: "Bake" }, ko: { name: "빵", start: "반죽 시작", quantity: "개수" } }),
    lead: "salt-roll",
    rows: [
      { id: "salt-roll", name: f.text({ en: "Salt roll", ko: "소금빵" }), start: f.text({ en: "3:10", ko: "3시 10분" }), quantity: 84, adjusted: 76 },
      { id: "milk-loaf", name: f.text({ en: "Milk loaf", ko: "우유식빵" }), start: f.text({ en: "3:25", ko: "3시 25분" }), quantity: 32, adjusted: 30 },
      { id: "red-bean", name: f.text({ en: "Red bean bun", ko: "단팥빵" }), start: f.text({ en: "3:50", ko: "3시 50분" }), quantity: 48, adjusted: 44 },
      { id: "ciabatta", name: f.text({ en: "Ciabatta", ko: "치아바타" }), start: f.text({ en: "4:20", ko: "4시 20분" }), quantity: 26, adjusted: 26 },
      { id: "croissant", name: f.text({ en: "Croissant", ko: "크루아상" }), start: f.text({ en: "4:40", ko: "4시 40분" }), quantity: 40, adjusted: 34 },
    ],
    adjust: f.text({ en: "Count the rain forecast", ko: "비 예보 반영" }),
  },
  reasons: {
    title: f.text({ en: { before: "Why it says ", after: ",\nin writing" }, ko: { before: "왜 ", after: "개인지도\n같이 적어 둬요" } }),
    base: { label: f.text({ en: "The last four Fridays", ko: "지난 네 번의 금요일" }), value: 81, note: f.text({ en: "Starts from the average sold", ko: "평균 판매량에서 시작해요" }) },
    changes: [{ label: f.text({ en: "Graduation next door", ko: "옆 학교 졸업식" }), value: 3, note: f.text({ en: "Adds the events on your calendar", ko: "달력에 적어 둔 행사를 더해요" }) }],
    adjustment: {
      label: f.text({ en: "Rain in the morning", ko: "오전 비 예보" }),
      value: -8,
      note: f.text({ en: "Takes off what rainy days leave unsold", ko: "비 온 날 덜 팔린 만큼 빼요" }),
      offNote: f.text({ en: "Not counted while the forecast is off", ko: "비 예보를 켜면 빼요" }),
    },
    result: { label: f.text({ en: "Salt rolls tomorrow", ko: "내일 소금빵" }), unit: f.text({ en: "", ko: "개" }), note: f.text({ en: "Your own number always wins", ko: "직접 고친 숫자가 있으면 그 숫자로 바꿔요" }) },
  },
  closing: {
    title: f.text({ en: "Have the sheet ready\nbefore you mix", ko: "내일 반죽 전에\n작업표부터 받아 보세요" }),
    text: f.text({ en: "Bring four weeks of sales. A photo of your notebook is fine.", ko: "지난 네 주의 판매량만 있으면 돼요. 공책을 찍은 사진도 괜찮아요." }),
    action: { label: f.text({ en: "See my bakery’s numbers", ko: "우리 빵집 수량 보기" }), href: "/start" },
  },
  footer: {
    note: f.text({ en: "Proofsheet, for bakeries that open at seven", ko: "반죽표, 일곱 시에 문 여는 빵집을 위해" }),
    links: [{ label: f.text({ en: "Privacy", ko: "개인정보 처리방침" }), href: "/privacy" }, { label: f.text({ en: "Contact", ko: "문의" }), href: "/contact" }],
  },
});
