import type { Format } from "@/lib/format";
import type { DemoLandingContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): DemoLandingContent => ({
  brand: { label: f.text({ en: "Only Voice", ko: "목소리만" }), href: "/" },
  nav: { label: f.text({ en: "Install", ko: "설치하기" }), href: "/install" },
  // One warm voice in a dark, busy room. The scheme is held, because the lines are light.
  theme: {
    scheme: "dark",
    colors: {
      "--color-surface": "#120f14",
      "--color-surface-subtle": "#1d1820",
      "--color-surface-raised": "#1d1820",
      "--color-surface-muted": "#2b2430",
      "--color-fg": "#f7efe9",
      "--color-fg-subtle": "#b9aba9",
      "--color-line-subtle": "#2b2430",
      "--color-line": "#463b4a",
      "--color-line-strong": "#8d7f8f",
      "--color-line-interactive": "#ff8a5c",
      "--color-primary": "#ff8a5c",
      "--color-primary-hover": "#ffa680",
      "--color-primary-pressed": "#ffbfa3",
      "--color-primary-fg": "#ffa680",
      "--color-primary-subtle": "#3d2018",
      "--color-on-primary": "#1c0d07",
      "--color-focus": "#ffa680",
      "--color-glow-1": "#ff8a5c",
      "--color-glow-2": "#6d5f86",
      "--color-glow-3": "#4b4266",
    },
  },
  hero: {
    title: f.text({ en: "They won’t hear\nthe grinder", ko: "옆자리 그라인더는\n안 들려요" }),
    text: f.text({ en: "This is a call from a café. Move the slider until only your voice reaches the other side.", ko: "카페에서 받은 전화예요. 손잡이를 밀면 상대방에게 가는 소리에서 내 목소리만 남아요." }),
    action: { label: f.text({ en: "Hear it on my phone", ko: "내 전화로 들어 보기" }), href: "/listen" },
  },
  demo: {
    label: f.text({ en: "Background sound taken out", ko: "주변 소리 빼기" }),
    value: f.text({ en: { before: "Background sound ", after: "% out" }, ko: { before: "주변 소리 ", after: "% 빼기" } }),
    start: 20,
  },
  limits: {
    title: f.text({ en: "It doesn’t erase\neverything", ko: "다 지우지는\n않아요" }),
    text: f.text({ en: "Someone calling you still comes through, so you can look up.", ko: "누가 나를 부르는 소리는 남겨 둬요. 그래야 고개를 들 수 있어요." }),
    columns: f.text({ en: { name: "Sound", level: "Level", result: "Result" }, ko: { name: "카페에서 나는 소리", level: "크기", result: "상대방에게" } }),
    kept: "voice",
    rows: [
      { id: "grinder", name: f.text({ en: "Coffee grinder", ko: "커피 그라인더" }), level: "78 dB", result: f.text({ en: "Gone", ko: "안 들림" }) },
      { id: "table", name: f.text({ en: "Next table talking", ko: "옆자리 대화" }), level: "64 dB", result: f.text({ en: "Gone", ko: "안 들림" }) },
      { id: "keyboard", name: f.text({ en: "Keyboard", ko: "키보드" }), level: "52 dB", result: f.text({ en: "Gone", ko: "안 들림" }) },
      { id: "voice", name: f.text({ en: "Your voice", ko: "내 목소리" }), level: "61 dB", result: f.text({ en: "Unchanged", ko: "그대로" }) },
      { id: "called", name: f.text({ en: "“Excuse me”", ko: "“저기요” 하는 소리" }), level: "66 dB", result: f.text({ en: "Quieter", ko: "작게 들림" }) },
    ],
  },
  closing: {
    title: f.text({ en: "Take the next call\nwhere you are", ko: "다음 전화는\n앉은 자리에서 받으세요" }),
    text: f.text({ en: "Works in the call app you already use. The sound stays on your phone.", ko: "지금 쓰는 통화 앱에서 그대로 돼요. 소리는 휴대폰 밖으로 나가지 않아요." }),
    action: { label: f.text({ en: "Install", ko: "설치하기" }), href: "/install" },
  },
  footer: {
    note: f.text({ en: "Only Voice, for calls from loud places", ko: "목소리만, 시끄러운 곳에서 받는 전화를 위해" }),
    links: [{ label: f.text({ en: "Privacy", ko: "개인정보 처리방침" }), href: "/privacy" }, { label: f.text({ en: "Contact", ko: "문의" }), href: "/contact" }],
  },
});
