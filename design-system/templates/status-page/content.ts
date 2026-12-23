import type { Format } from "@/lib/format";
import type { StatusContent } from "./parts/types";

/*
 * A status page has no example domain: it is the same for any product. What is the product's own is here:
 * where home is, who grants access, where support and outage news live, and the voice of each case. This is
 * the only file that knows them. To make the page yours, rewrite the links and, if your product speaks
 * differently, the words. A link the brief does not give is asked about or left out (each is optional but
 * home), never copied from here.
 */

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): StatusContent => ({
  kinds: {
    "not-found": {
      title: f.text({ en: "We can't find this page", ko: "페이지를 찾을 수 없어요" }),
      description: f.text({
        en: "The address may be mistyped, or the page was moved or deleted.",
        ko: "주소가 잘못 입력됐거나, 페이지가 옮겨지거나 삭제됐을 수 있어요.",
      }),
      code: 404,
    },
    forbidden: {
      title: f.text({ en: "You don't have access to this page", ko: "이 페이지를 볼 권한이 없어요" }),
      description: f.text({
        en: "Your account isn't allowed to see it. A workspace admin can give you access.",
        ko: "지금 계정으로는 볼 수 없어요. 워크스페이스 관리자가 권한을 줄 수 있어요.",
      }),
      code: 403,
    },
    "server-error": {
      title: f.text({ en: "Something went wrong on our side", ko: "서버에 문제가 생겼어요" }),
      description: f.text({
        en: "It's not something you did. Try again in a moment. If it keeps happening, contact support with the details below.",
        ko: "이용 중인 분의 잘못이 아니에요. 잠시 후 다시 시도해 주세요. 계속 이러면 아래 정보와 함께 문의해 주세요.",
      }),
      code: 500,
    },
    maintenance: {
      title: f.text({ en: "We're down for maintenance", ko: "서비스 점검 중이에요" }),
      description: f.text({
        en: "We're upgrading the database. Everything you saved is safe, and you can carry on once we're back.",
        ko: "데이터베이스를 업그레이드하고 있어요. 저장한 내용은 그대로 있고, 점검이 끝나면 이어서 쓸 수 있어요.",
      }),
    },
  },
  home: { label: f.text({ en: "Go to Home", ko: "홈으로 가기" }), href: "/" },
  access: { label: f.text({ en: "Ask a workspace admin", ko: "워크스페이스 관리자에게 요청" }), href: "/workspace/request-access" },
  support: { label: f.text({ en: "Contact support", ko: "고객센터 문의" }), href: "/support" },
  statusUpdates: { label: f.text({ en: "See service status", ko: "서비스 상태 보기" }), href: "https://status.example.com" },
  text: {
    retry: f.text({ en: "Try again", ko: "다시 시도" }),
    back: f.text({ en: "Go back", ko: "이전 페이지로" }),
    reference: f.text({ en: "For support", ko: "문의할 때 알려 주세요" }),
    code: f.text({ en: "Error code", ko: "오류 코드" }),
    referenceId: f.text({ en: "Reference", ko: "참조 번호" }),
    time: f.text({ en: "Time", ko: "발생 시각" }),
    path: f.text({ en: "Address", ko: "주소" }),
    window: f.text({ en: "Maintenance window", ko: "점검 시간" }),
    started: f.text({ en: "Started", ko: "시작" }),
    expectedBack: f.text({ en: "Expected back", ko: "재개 예정" }),
    unknownEnd: f.text({ en: "Not known yet. We'll post updates on the service status page.", ko: "아직 정해지지 않았어요. 서비스 상태 페이지에서 알려 드릴게요." }),
  },
});

/** For the stories: what a real failure carries, at its longest, and a maintenance window. */
export const samples = {
  /** A failed request as the server logged it. */
  failure: { id: "req_7f3a9c21e4b8", at: new Date(2026, 11, 9, 14, 32), path: "/settings/billing" },
  /** The longest real address and reference: a deep link with a query, a long trace id. */
  longest: {
    id: "req_7f3a9c21e4b84d0fa1c6b2e95d7083f1-retry-2",
    at: new Date(2026, 11, 9, 14, 32),
    path: "/workspace/reports/quarterly-revenue-by-region/2026-q4/export?format=xlsx&columns=region,channel,net_revenue,refunds",
  },
  /** Tonight's planned maintenance. */
  maintenance: { from: new Date(2026, 11, 9, 2, 0), until: new Date(2026, 11, 9, 6, 0) },
} as const;
