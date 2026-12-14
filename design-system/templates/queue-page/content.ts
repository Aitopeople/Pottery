import { formatCount, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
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

const products = sample({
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

const customers = sample({
  en: ["Hana Seo", "Daniel Oh", "Grace Han", "Ryan Baek", "Sofia Moon", "Jay Shin", "Yuna Kwon", "Leo Song", "Mina Yoo"],
  ko: ["서하나", "오준서", "한지민", "백승우", "문소희", "신재현", "권유나", "송민호", "유미나"],
});

/** Return reasons, then exchange reasons. */
const returns = sample({ en: ["Changed my mind", "Arrived damaged", "Not as pictured", "Wrong item sent"], ko: ["단순 변심", "배송 중 파손", "상품 정보와 다름", "오배송"] });
const exchanges = sample({ en: ["Size too small", "Wants another colour"], ko: ["사이즈가 작음", "색상 교환"] });
const types = sample({ en: { return: "Return", exchange: "Exchange" }, ko: { return: "반품", exchange: "교환" } });

/** Most rows wait at the front; fewer are further along. */
const stageCycle: ReturnRequest["status"][] = ["requested", "requested", "collecting", "requested", "inspecting", "collecting", "done", "rejected"];

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/** 32 requests from the last five days, newest first, about three hours apart. */
const requests: ReturnRequest[] = Array.from({ length: 32 }, (_, i) => {
  const [product, option] = products[i % products.length];
  const exchange = i % 3 === 2;
  const requestedAt = new Date(2026, 11, 9, 17, 40 - i * 197);
  const orderedAt = new Date(requestedAt.getFullYear(), requestedAt.getMonth(), requestedAt.getDate() - 3 - (i % 4), 10 + (i % 9), (i * 23) % 60);
  return {
    id: `RT-2612-${pad(432 - i, 4)}`,
    type: exchange ? types.exchange : types.return,
    orderId: `ORD-${pad(orderedAt.getMonth() + 1, 2)}${pad(orderedAt.getDate(), 2)}-${pad(1000 + ((i * 389) % 9000), 4)}`,
    requestedAt,
    orderedAt,
    product,
    option,
    customer: customers[(i * 5) % customers.length],
    reason: exchange ? exchanges[i % exchanges.length] : returns[i % returns.length],
    status: stageCycle[i % stageCycle.length],
  };
});

export const content: QueueContent<ReturnRequest> = {
  entity: requestWords,
  text: {
    title: sample({ en: "Returns and exchanges", ko: "반품·교환 관리" }),
    firstUse: {
      title: sample({ en: "No return or exchange requests yet", ko: "아직 들어온 반품·교환 요청이 없어요" }),
      description: sample({
        en: "When a customer asks to return or exchange an order, the request waits here for you to approve it.",
        ko: "고객이 주문을 반품하거나 교환해 달라고 하면, 승인을 기다리는 요청이 여기에 쌓여요.",
      }),
    },
    keyword: {
      label: sample({ en: "Keyword", ko: "검색어" }),
      placeholder: sample({ en: "Product or customer", ko: "상품명, 주문자" }),
    },
    ids: {
      label: sample({ en: "Request or order numbers", ko: "요청·주문번호" }),
      placeholder: sample({ en: "Paste numbers from a spreadsheet", ko: "엑셀에서 번호를 붙여 넣어요" }),
    },
    period: sample({ en: "Period", ko: "기간" }),
    import: {
      title: sample({ en: "Add pickup tracking numbers", ko: "회수 송장 일괄 등록" }),
      description: sample({
        en: "Upload the courier's tracking numbers for many pickups at once.",
        ko: "택배사 회수 송장번호를 파일로 한 번에 등록해요.",
      }),
    },
    exportReason: sample({ en: "For example, sending the pickup list to the courier", ko: "예: 택배사에 회수 목록 전달" }),
  },
  fields: [
    { key: "id", header: sample({ en: "Request", ko: "요청번호" }), kind: "id" },
    { key: "requestedAt", header: sample({ en: "Requested", ko: "요청 일시" }), kind: "datetime", sortable: true, sortFirst: "asc", secondaryOnCard: true },
    { key: "type", header: sample({ en: "Type and order", ko: "구분·주문번호" }), kind: "text", secondary: "orderId" },
    { key: "product", header: sample({ en: "Product", ko: "상품" }), kind: "text", secondary: "option", searchable: true },
    { key: "customer", header: sample({ en: "Customer", ko: "주문자" }), kind: "text", searchable: true, secondaryOnCard: true },
    { key: "reason", header: sample({ en: "Reason", ko: "사유" }), kind: "text" },
    { key: "status", header: sample({ en: "Stage", ko: "처리 상태" }), kind: "status" },
  ],
  rowId: (request) => request.id,
  idKeys: ["id", "orderId"],
  defaultSort: { key: "requestedAt", direction: "asc" },
  statuses: [
    {
      value: "requested",
      label: sample({ en: "Requested", ko: "요청 접수" }),
      tone: "warning",
      empty: {
        title: sample({ en: "No requests waiting for approval", ko: "승인을 기다리는 요청이 없어요" }),
        description: sample({ en: "New return and exchange requests appear here as customers send them.", ko: "고객이 반품·교환을 요청하면 여기에 바로 보여요." }),
      },
    },
    {
      value: "collecting",
      label: sample({ en: "Collecting", ko: "회수 중" }),
      tone: "info",
      empty: {
        title: sample({ en: "Nothing is being picked up", ko: "회수 중인 상품이 없어요" }),
        description: sample({ en: "Approved requests wait here until the courier picks the item up.", ko: "승인한 요청은 택배사가 상품을 회수할 때까지 여기에 있어요." }),
      },
    },
    {
      value: "inspecting",
      label: sample({ en: "Inspecting", ko: "검수 중" }),
      tone: "info",
      empty: {
        title: sample({ en: "Nothing to inspect", ko: "검수할 상품이 없어요" }),
        description: sample({ en: "Items appear here once they are back in the warehouse.", ko: "상품이 창고에 도착하면 여기에 보여요." }),
      },
    },
    {
      value: "done",
      label: sample({ en: "Completed", ko: "처리 완료" }),
      tone: "success",
      empty: {
        title: sample({ en: "No completed requests", ko: "처리를 마친 요청이 없어요" }),
        description: sample({ en: "Refunded returns and shipped exchanges are kept here.", ko: "환불한 반품과 다시 보낸 교환이 여기에 남아요." }),
      },
    },
    {
      value: "rejected",
      label: sample({ en: "Rejected", ko: "반려" }),
      tone: "neutral",
      empty: {
        title: sample({ en: "No rejected requests", ko: "반려한 요청이 없어요" }),
        description: sample({ en: "Requests you turn down are kept here with the reason you gave.", ko: "반려한 요청은 남긴 사유와 함께 여기에 보관돼요." }),
      },
    },
  ],
  defaultStatus: "requested",
  moves: [
    {
      id: "approve",
      from: ["requested"],
      to: "collecting",
      label: (count) => sample({ en: `Approve ${formatCount(count, requestWords)}`, ko: `${formatCount(count, requestWords)} 승인` }),
    },
    {
      id: "picked-up",
      from: ["collecting"],
      to: "inspecting",
      label: (count) => sample({ en: `Mark ${formatCount(count, requestWords)} picked up`, ko: `${formatCount(count, requestWords)} 회수 완료` }),
    },
    {
      id: "complete",
      from: ["inspecting"],
      to: "done",
      label: (count) => sample({ en: `Complete ${formatCount(count, requestWords)}`, ko: `${formatCount(count, requestWords)} 처리 완료` }),
    },
    {
      id: "reject",
      from: ["requested", "inspecting"],
      to: "rejected",
      tone: "danger",
      label: (count) => sample({ en: `Reject ${formatCount(count, requestWords)}`, ko: `${formatCount(count, requestWords)} 반려` }),
      reason: {
        title: (count) => sample({ en: `Reject ${formatCount(count, requestWords)}?`, ko: `${josa(formatCount(count, requestWords), "을/를")} 반려할까요?` }),
        label: sample({ en: "Reason the customer sees", ko: "고객에게 보이는 반려 사유" }),
        placeholder: sample({ en: "For example, the item was used", ko: "예: 사용 흔적이 있어 반품할 수 없어요" }),
      },
    },
  ],
  dateBases: [
    { value: "requested", label: sample({ en: "Request date", ko: "요청일" }), key: "requestedAt" },
    { value: "ordered", label: sample({ en: "Order date", ko: "주문일" }), key: "orderedAt" },
  ],
  rowActions: [
    { id: "view", label: sample({ en: "View request", ko: "요청 상세 보기" }) },
    { id: "order", label: sample({ en: "View order", ko: "주문 보기" }) },
    { id: "message", label: sample({ en: "Message customer", ko: "주문자에게 메시지" }) },
  ],
  exportColumns: [
    { key: "id", label: sample({ en: "Request number", ko: "요청번호" }) },
    { key: "orderId", label: sample({ en: "Order number", ko: "주문번호" }) },
    { key: "requestedAt", label: sample({ en: "Requested", ko: "요청 일시" }) },
    { key: "type", label: sample({ en: "Return or exchange", ko: "반품·교환" }) },
    { key: "product", label: sample({ en: "Product and option", ko: "상품과 옵션" }) },
    { key: "reason", label: sample({ en: "Reason", ko: "사유" }) },
    { key: "status", label: sample({ en: "Stage", ko: "처리 상태" }) },
    { key: "customer", label: sample({ en: "Customer name", ko: "주문자 이름" }), personal: true },
    { key: "phone", label: sample({ en: "Phone number", ko: "연락처" }), personal: true, defaultSelected: false },
    { key: "address", label: sample({ en: "Pickup address", ko: "회수지 주소" }), personal: true, defaultSelected: false },
  ],
  // Asking why and setting a password before personal data leaves in a file is a Korean back-office rule:
  // it shows in the Korean stories only. Leave it out, or turn it on, by your own rules.
  exportSensitive: sample<QueueContent<ReturnRequest>["exportSensitive"]>({ en: undefined, ko: { reason: true, password: true } }),
  rows: requests,
};

/**
 * Stands in for the server's answer to a move: these requests cannot move on, with the reason it gives.
 * Your server decides this; delete it with `sampleQueue`.
 */
export const sampleFailures: Record<string, string> = {
  [requests[25].id]: sample({ en: "The courier couldn't book a pickup at this address", ko: "이 주소로는 택배 회수를 예약하지 못했어요" }),
  [requests[17].id]: sample({ en: "The order was already canceled and refunded", ko: "이미 취소·환불된 주문이에요" }),
  [requests[21].id]: sample({ en: "The courier hasn't scanned the parcel yet", ko: "택배사에서 아직 회수 스캔이 없어요" }),
};

/** The worst real rows, the oldest waiting: names and products of real, extreme length, and a long reason. */
export const longRows: ReturnRequest[] = [
  {
    id: "RT-2612-0399",
    type: types.exchange,
    orderId: "ORD-1201-8841",
    requestedAt: new Date(2026, 11, 3, 9, 2),
    orderedAt: new Date(2026, 10, 29, 21, 15),
    product: sample({
      en: "Organic cotton oversized hooded sweatshirt with brushed fleece lining (limited winter edition)",
      ko: "오가닉 코튼 기모 안감 오버사이즈 후드 스웨트셔츠 겨울 한정판 리미티드 에디션",
    }),
    option: sample({ en: "Size XXL · Heather grey melange", ko: "XXL · 헤더 그레이 멜란지" }),
    customer: sample({ en: "Maximilian Alexander Wolfeschlegelsteinhausen", ko: "남궁하늘별빛가람누리" }),
    reason: sample({
      en: "The sleeves are much longer than the size chart says, and the colour is darker than in the photos",
      ko: "소매 길이가 사이즈표보다 훨씬 길고, 색상도 상품 사진보다 많이 어두워서 교환하고 싶어요",
    }),
    status: "requested",
  },
];

/** A number that matches no request: one from another month. */
export const noMatch = "RT-2611-0001";
