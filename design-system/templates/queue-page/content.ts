import { calendarDay, josa, type Format } from "@/lib/format";
import type { QueueContent } from "./parts/types";

/*
 * The example domain: return and exchange requests in an online store, waiting to be approved, picked up,
 * inspected and closed. This is the only file that knows it. To make the page yours, rewrite this file with
 * your own requests: what one row is, its fields, the stages it waits in, how it moves between them, the
 * dates and numbers people search by. A value the brief does not give is asked about or marked as an
 * assumption, never copied from here.
 */

export interface ReturnRequest {
  /** The request's own number. */
  id: string;
  /** Return or exchange, as people read it. */
  type: string;
  /** The order it came from. */
  orderId: string;
  requestedAt: Date;
  orderedAt: Date;
  product: string;
  /** Size and colour, under the product. */
  option: string;
  customer: string;
  reason: string;
  status: "requested" | "collecting" | "inspecting" | "done" | "rejected";
}

/** The row the page is built for. */
export type Row = ReturnRequest;

const requestWords = { en: { one: "request", other: "requests" }, ko: { noun: "요청", counter: "건" } };

const productsIn = (f: Format) => f.text({
  en: [
    ["Linen-blend overshirt", "Size M · Oatmeal"],
    ["Wool crew-neck sweater", "Size L · Charcoal"],
    ["Leather card wallet", "One size · Tan"],
    ["Running shoes", "270 mm · White"],
    ["Stainless tumbler 500 ml", "Matte black"],
    ["Cotton bedding set (queen)", "Ivory"],
    ["Hooded down parka", "Size S · Navy"],
  ],
  ko: [
    ["린넨 혼방 오버셔츠", "M · 오트밀"],
    ["울 크루넥 스웨터", "L · 차콜"],
    ["가죽 카드 지갑", "단일 · 탄"],
    ["러닝화", "270mm · 화이트"],
    ["스테인리스 텀블러 500ml", "매트 블랙"],
    ["면 침구 세트(퀸)", "아이보리"],
    ["후드 다운 파카", "S · 네이비"],
  ],
}) as [string, string][];

const customersIn = (f: Format) => f.text({
  en: ["Hana Seo", "Daniel Oh", "Grace Han", "Ryan Baek", "Sofia Moon", "Jay Shin", "Yuna Kwon", "Leo Song", "Mina Yoo"],
  ko: ["서하나", "오준서", "한지민", "백승우", "문소희", "신재현", "권유나", "송민호", "유미나"],
});

/** Return reasons, then exchange reasons. */
const returnsIn = (f: Format) => f.text({ en: ["Changed my mind", "Arrived damaged", "Not as pictured", "Wrong item sent"], ko: ["단순 변심", "배송 중 파손", "상품 정보와 다름", "오배송"] });
const exchangesIn = (f: Format) => f.text({ en: ["Size too small", "Wants another colour"], ko: ["사이즈가 작음", "색상 교환"] });
const typesIn = (f: Format) => f.text({ en: { return: "Return", exchange: "Exchange" }, ko: { return: "반품", exchange: "교환" } });

/** Most rows wait at the front; fewer are further along. */
const stageCycle: ReturnRequest["status"][] = ["requested", "requested", "collecting", "requested", "inspecting", "collecting", "done", "rejected"];

const pad = (n: number, width: number) => String(n).padStart(width, "0");

const requestId = (i: number) => `RT-2612-${pad(432 - i, 4)}`;

/** A moment in Seoul, months from 0: the same instant on the server and in every reader's browser. */
const seoul = (month: number, day: number, hour: number, minute: number) => new Date(Date.UTC(2026, month, day, hour - 9, minute));

/** 32 requests from the last five days, newest first, about three hours apart. */
const requestsIn = (f: Format): ReturnRequest[] => {
  const [products, customers, returns, exchanges, types] = [productsIn(f), customersIn(f), returnsIn(f), exchangesIn(f), typesIn(f)];
  return Array.from({ length: 32 }, (_, i) => {
    const [product, option] = products[i % products.length];
    const exchange = i % 3 === 2;
    const requestedAt = seoul(11, 9, 17, 40 - i * 197);
    const requestDay = calendarDay(requestedAt, "Asia/Seoul");
    const orderDay = new Date(2026, requestDay.getMonth(), requestDay.getDate() - 3 - (i % 4));
    return {
      id: requestId(i),
      type: exchange ? types.exchange : types.return,
      orderId: `ORD-${pad(orderDay.getMonth() + 1, 2)}${pad(orderDay.getDate(), 2)}-${pad(1000 + ((i * 389) % 9000), 4)}`,
      requestedAt,
      orderedAt: seoul(orderDay.getMonth(), orderDay.getDate(), 10 + (i % 9), (i * 23) % 60),
      product,
      option,
      customer: customers[(i * 5) % customers.length],
      reason: exchange ? exchanges[i % exchanges.length] : returns[i % returns.length],
      status: stageCycle[i % stageCycle.length],
    };
  });
};

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): QueueContent<ReturnRequest> => ({
  entity: requestWords,
  text: {
    title: f.text({ en: "Returns and exchanges", ko: "반품·교환 관리" }),
    firstUse: {
      title: f.text({ en: "No return or exchange requests yet", ko: "아직 들어온 반품·교환 요청이 없어요" }),
      description: f.text({
        en: "When a customer asks to return or exchange an order, the request waits here for you to approve it.",
        ko: "고객이 주문을 반품하거나 교환해 달라고 하면, 승인을 기다리는 요청이 여기에 쌓여요.",
      }),
    },
    keyword: {
      label: f.text({ en: "Keyword", ko: "검색어" }),
      placeholder: f.text({ en: "Product or customer", ko: "상품명, 주문자" }),
    },
    ids: {
      label: f.text({ en: "Request or order numbers", ko: "요청·주문번호" }),
      placeholder: f.text({ en: "Paste numbers from a spreadsheet", ko: "엑셀에서 번호를 붙여 넣어요" }),
    },
    period: f.text({ en: "Period", ko: "기간" }),
    import: {
      title: f.text({ en: "Add pickup tracking numbers", ko: "회수 송장 일괄 등록" }),
      description: f.text({
        en: "Upload the courier's tracking numbers for many pickups at once.",
        ko: "택배사 회수 송장번호를 파일로 한 번에 등록해요.",
      }),
    },
    exportReason: f.text({ en: "For example, sending the pickup list to the courier", ko: "예: 택배사에 회수 목록 전달" }),
  },
  fields: [
    { key: "id", header: f.text({ en: "Request", ko: "요청번호" }), kind: "id" },
    { key: "requestedAt", header: f.text({ en: "Requested", ko: "요청 일시" }), kind: "datetime", sortable: true, sortFirst: "asc", secondaryOnCard: true },
    { key: "type", header: f.text({ en: "Type and order", ko: "구분·주문번호" }), kind: "text", secondary: "orderId" },
    { key: "product", header: f.text({ en: "Product", ko: "상품" }), kind: "text", secondary: "option", searchable: true },
    { key: "customer", header: f.text({ en: "Customer", ko: "주문자" }), kind: "text", searchable: true, secondaryOnCard: true },
    { key: "reason", header: f.text({ en: "Reason", ko: "사유" }), kind: "text" },
    { key: "status", header: f.text({ en: "Stage", ko: "처리 상태" }), kind: "status" },
  ],
  rowId: (request) => request.id,
  idKeys: ["id", "orderId"],
  defaultSort: { key: "requestedAt", direction: "asc" },
  statuses: [
    {
      value: "requested",
      label: f.text({ en: "Requested", ko: "요청 접수" }),
      tone: "warning",
      empty: {
        title: f.text({ en: "No requests waiting for approval", ko: "승인을 기다리는 요청이 없어요" }),
        description: f.text({ en: "New return and exchange requests appear here as customers send them.", ko: "고객이 반품·교환을 요청하면 여기에 바로 보여요." }),
      },
    },
    {
      value: "collecting",
      label: f.text({ en: "Collecting", ko: "회수 중" }),
      tone: "info",
      empty: {
        title: f.text({ en: "Nothing is being picked up", ko: "회수 중인 상품이 없어요" }),
        description: f.text({ en: "Approved requests wait here until the courier picks the item up.", ko: "승인한 요청은 택배사가 상품을 회수할 때까지 여기에 있어요." }),
      },
    },
    {
      value: "inspecting",
      label: f.text({ en: "Inspecting", ko: "검수 중" }),
      tone: "info",
      empty: {
        title: f.text({ en: "Nothing to inspect", ko: "검수할 상품이 없어요" }),
        description: f.text({ en: "Items appear here once they are back in the warehouse.", ko: "상품이 창고에 도착하면 여기에 보여요." }),
      },
    },
    {
      value: "done",
      label: f.text({ en: "Completed", ko: "처리 완료" }),
      tone: "success",
      empty: {
        title: f.text({ en: "No completed requests", ko: "처리를 마친 요청이 없어요" }),
        description: f.text({ en: "Refunded returns and shipped exchanges are kept here.", ko: "환불한 반품과 다시 보낸 교환이 여기에 남아요." }),
      },
    },
    {
      value: "rejected",
      label: f.text({ en: "Rejected", ko: "반려" }),
      tone: "neutral",
      empty: {
        title: f.text({ en: "No rejected requests", ko: "반려한 요청이 없어요" }),
        description: f.text({ en: "Requests you turn down are kept here with the reason you gave.", ko: "반려한 요청은 남긴 사유와 함께 여기에 보관돼요." }),
      },
    },
  ],
  defaultStatus: "requested",
  moves: [
    {
      id: "approve",
      from: ["requested"],
      to: "collecting",
      label: (count) => f.text({ en: `Approve ${f.count(count, requestWords)}`, ko: `${f.count(count, requestWords)} 승인` }),
    },
    {
      id: "picked-up",
      from: ["collecting"],
      to: "inspecting",
      label: (count) => f.text({ en: `Mark ${f.count(count, requestWords)} picked up`, ko: `${f.count(count, requestWords)} 회수 완료` }),
    },
    {
      id: "complete",
      from: ["inspecting"],
      to: "done",
      label: (count) => f.text({ en: `Complete ${f.count(count, requestWords)}`, ko: `${f.count(count, requestWords)} 처리 완료` }),
    },
    {
      id: "reject",
      from: ["requested", "inspecting"],
      to: "rejected",
      tone: "danger",
      label: (count) => f.text({ en: `Reject ${f.count(count, requestWords)}`, ko: `${f.count(count, requestWords)} 반려` }),
      reason: {
        title: (count) => f.text({ en: `Reject ${f.count(count, requestWords)}?`, ko: `${josa(f.count(count, requestWords), "을/를")} 반려할까요?` }),
        label: f.text({ en: "Reason the customer sees", ko: "고객에게 보이는 반려 사유" }),
        placeholder: f.text({ en: "For example, the item was used", ko: "예: 사용 흔적이 있어 반품할 수 없어요" }),
      },
    },
  ],
  dateBases: [
    { value: "requested", label: f.text({ en: "Request date", ko: "요청일" }), key: "requestedAt" },
    { value: "ordered", label: f.text({ en: "Order date", ko: "주문일" }), key: "orderedAt" },
  ],
  rowActions: [
    { id: "view", label: f.text({ en: "View request", ko: "요청 상세 보기" }) },
    { id: "order", label: f.text({ en: "View order", ko: "주문 보기" }) },
    { id: "message", label: f.text({ en: "Message customer", ko: "주문자에게 메시지" }) },
  ],
  exportColumns: [
    { key: "id", label: f.text({ en: "Request number", ko: "요청번호" }) },
    { key: "orderId", label: f.text({ en: "Order number", ko: "주문번호" }) },
    { key: "requestedAt", label: f.text({ en: "Requested", ko: "요청 일시" }) },
    { key: "type", label: f.text({ en: "Return or exchange", ko: "반품·교환" }) },
    { key: "product", label: f.text({ en: "Product and option", ko: "상품과 옵션" }) },
    { key: "reason", label: f.text({ en: "Reason", ko: "사유" }) },
    { key: "status", label: f.text({ en: "Stage", ko: "처리 상태" }) },
    { key: "customer", label: f.text({ en: "Customer name", ko: "주문자 이름" }), personal: true },
    { key: "phone", label: f.text({ en: "Phone number", ko: "연락처" }), personal: true, defaultSelected: false },
    { key: "address", label: f.text({ en: "Pickup address", ko: "회수지 주소" }), personal: true, defaultSelected: false },
  ],
  // Asking why and setting a password before personal data leaves in a file is a Korean back-office rule:
  // it shows in the Korean stories only. Leave it out, or turn it on, by your own rules.
  exportSensitive: f.text<QueueContent<ReturnRequest>["exportSensitive"]>({ en: undefined, ko: { reason: true, password: true } }),
  rows: requestsIn(f),
});

/**
 * Stands in for the server's answer to a move: these requests cannot move on, with the reason it gives.
 * Your server decides this; delete it with `sampleQueue`.
 */
export const sampleFailuresIn = (f: Format): Record<string, string> => ({
  [requestId(25)]: f.text({ en: "The courier couldn't book a pickup at this address", ko: "이 주소로는 택배 회수를 예약하지 못했어요" }),
  [requestId(17)]: f.text({ en: "The order was already canceled and refunded", ko: "이미 취소·환불된 주문이에요" }),
  [requestId(21)]: f.text({ en: "The courier hasn't scanned the parcel yet", ko: "택배사에서 아직 회수 스캔이 없어요" }),
});

/** The worst real rows, the oldest waiting: names and products of real, extreme length, and a long reason. */
export const longRowsIn = (f: Format): ReturnRequest[] => [
  {
    id: "RT-2612-0399",
    type: typesIn(f).exchange,
    orderId: "ORD-1201-8841",
    requestedAt: seoul(11, 3, 9, 2),
    orderedAt: seoul(10, 29, 21, 15),
    product: f.text({
      en: "Organic cotton oversized hooded sweatshirt with brushed fleece lining (limited winter edition)",
      ko: "오가닉 코튼 기모 안감 오버사이즈 후드 스웨트셔츠 겨울 한정판 리미티드 에디션",
    }),
    option: f.text({ en: "Size XXL · Heather grey melange", ko: "XXL · 헤더 그레이 멜란지" }),
    customer: f.text({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
    reason: f.text({
      en: "The sleeves are much longer than the size chart says, and the colour is darker than in the photos",
      ko: "소매 길이가 사이즈표보다 훨씬 길고, 색상도 상품 사진보다 많이 어두워서 교환하고 싶어요",
    }),
    status: "requested",
  },
];

/** A number that matches no request: one from another month. */
export const noMatch = "RT-2611-0001";
