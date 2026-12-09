import type { AddressValue } from "@/components/ui/address-field";
import { sample } from "@/lib/sample";
import type { FormContent, FormGroup } from "./parts/types";

/*
 * The example domain: a product an online store lists for sale. This is the only file that knows it. To
 * make the page yours, rewrite this file with your own record: what it is, its fields in groups with their
 * rules and messages, what a new one starts with, and a real one to edit. A rule, message or default the
 * brief does not give is asked about or marked as an assumption, never copied from here.
 */

export interface Product {
  /** Given by the server; a new product has none yet. */
  id?: string;
  name: string;
  /** `""` until one is chosen. */
  category: string;
  /** The seller's own code for the product; optional. */
  sku: string;
  description: string;
  /** In won, VAT included. */
  price: number | null;
  stock: number | null;
  taxFree: boolean;
  /** `"YYYY-MM-DD"`. */
  saleDate: string | null;
  /** `"HH:mm"`. */
  saleTime: string | null;
  /** Where returns are sent. Korean stores give one per product; the English example has no such field. */
  returnAddress: AddressValue;
}

/** The record the page is built for. */
export type Values = Product;

const blankAddress: AddressValue = { postcode: "", address: "", detail: "" };

/** A Korean store gives a return address with each product: the section shows only in the Korean example. */
const returns: FormGroup<Product>[] = sample({
  en: [],
  ko: [
    {
      id: "returns",
      legend: "반품 정보",
      fields: [
        {
          name: "returnAddress",
          kind: "address",
          label: "반품지 주소",
          description: "고객이 반품한 상품을 받을 주소예요. 택배사에 반품을 접수할 때 써요.",
          required: true,
          errors: { valueMissing: "반품지 주소를 검색해서 골라 주세요" },
        },
      ],
    },
  ],
});

export const content: FormContent<Product> = {
  entity: { one: sample({ en: "product", ko: "상품" }) },
  title: { create: sample({ en: "New product", ko: "상품 등록" }), edit: sample({ en: "Edit product", ko: "상품 수정" }) },
  description: {
    create: sample({ en: "Enter what customers see, the price, and how many you can sell.", ko: "고객에게 보일 정보와 가격, 판매할 수량을 입력해 주세요." }),
    edit: (product) => product.name,
  },
  submit: {
    create: { label: sample({ en: "Register product", ko: "상품 등록하기" }), pending: sample({ en: "Registering…", ko: "등록하는 중…" }) },
    edit: { label: sample({ en: "Save changes", ko: "변경 사항 저장" }), pending: sample({ en: "Saving…", ko: "저장하는 중…" }) },
  },
  saved: { create: sample({ en: "Registered the product", ko: "상품을 등록했어요" }), edit: sample({ en: "Saved your changes", ko: "변경 사항을 저장했어요" }) },
  sections: [
    {
      id: "details",
      legend: sample({ en: "Product details", ko: "상품 정보" }),
      fields: [
        {
          name: "name",
          kind: "text",
          label: sample({ en: "Product name", ko: "상품명" }),
          description: sample({ en: "Shown in search results and on the product page. Up to 60 characters.", ko: "검색 결과와 상품 페이지에 보여요. 60자까지 쓸 수 있어요." }),
          required: true,
          maxLength: 60,
          errors: {
            valueMissing: sample({ en: "Enter a product name", ko: "상품명을 입력해 주세요" }),
            tooLong: sample({ en: "Enter a product name of 60 characters or fewer", ko: "상품명을 60자 이하로 입력해 주세요" }),
          },
        },
        {
          name: "category",
          kind: "select",
          label: sample({ en: "Category", ko: "카테고리" }),
          placeholder: sample({ en: "Choose a category", ko: "카테고리 선택" }),
          required: true,
          options: sample({
            en: [
              { value: "clothing", label: "Clothing" },
              { value: "accessories", label: "Bags and accessories" },
              { value: "beauty", label: "Beauty" },
              { value: "home", label: "Home and living" },
              { value: "food", label: "Food" },
              { value: "digital", label: "Digital" },
            ],
            ko: [
              { value: "clothing", label: "의류" },
              { value: "accessories", label: "가방·잡화" },
              { value: "beauty", label: "뷰티" },
              { value: "home", label: "홈·리빙" },
              { value: "food", label: "식품" },
              { value: "digital", label: "디지털" },
            ],
          }),
          errors: { valueMissing: sample({ en: "Choose a category", ko: "카테고리를 골라 주세요" }) },
        },
        {
          name: "sku",
          kind: "text",
          label: sample({ en: "Seller code", ko: "판매자 상품코드" }),
          description: sample({ en: "Your own code for the product, shown on orders. Letters, digits and hyphens.", ko: "직접 정하는 상품 코드로, 주문서에 보여요. 영문, 숫자, 하이픈만 쓸 수 있어요." }),
          maxLength: 30,
          pattern: "[A-Za-z0-9\\-]+",
          autoComplete: "off",
          errors: { patternMismatch: sample({ en: "Use only letters, digits and hyphens, like TS-OC-0412", ko: "TS-OC-0412처럼 영문, 숫자, 하이픈만 입력해 주세요" }) },
        },
        {
          name: "description",
          kind: "textarea",
          label: sample({ en: "Description", ko: "상품 설명" }),
          description: sample({ en: "What it is made of, its sizes and how to look after it. 20 to 2,000 characters.", ko: "소재, 크기, 관리 방법을 적어 주세요. 20~2,000자로 써요." }),
          required: true,
          minLength: 20,
          maxLength: 2000,
          rows: 5,
          errors: {
            valueMissing: sample({ en: "Enter a description", ko: "상품 설명을 입력해 주세요" }),
            tooShort: sample({ en: "Enter a description of 20 characters or more", ko: "상품 설명을 20자 이상으로 입력해 주세요" }),
          },
        },
      ],
    },
    {
      id: "price",
      legend: sample({ en: "Pricing and inventory", ko: "가격과 재고" }),
      fields: [
        {
          name: "price",
          kind: "number",
          label: sample({ en: "Price", ko: "판매가" }),
          description: sample({ en: "In won, VAT included. From 100 to 100,000,000.", ko: "부가세를 포함한 원 단위 금액이에요. 100원~1억 원으로 정해요." }),
          required: true,
          min: 100,
          max: 100_000_000,
          errors: {
            valueMissing: sample({ en: "Enter a price", ko: "판매가를 입력해 주세요" }),
            badInput: sample({ en: "Enter the price in digits only, like 29000", ko: "29000처럼 숫자만 입력해 주세요" }),
            rangeUnderflow: sample({ en: "Enter a price of 100 or more", ko: "판매가를 100원 이상으로 입력해 주세요" }),
            rangeOverflow: sample({ en: "Enter a price of 100,000,000 or less", ko: "판매가를 1억 원 이하로 입력해 주세요" }),
          },
        },
        {
          name: "stock",
          kind: "number",
          label: sample({ en: "Stock", ko: "재고 수량" }),
          description: sample({ en: "How many you can sell. At 0 the product shows as sold out.", ko: "판매할 수 있는 수량이에요. 0이면 품절로 보여요." }),
          required: true,
          min: 0,
          max: 99_999,
          errors: {
            valueMissing: sample({ en: "Enter how many are in stock", ko: "재고 수량을 입력해 주세요" }),
            badInput: sample({ en: "Enter the stock in digits only, like 140", ko: "140처럼 숫자만 입력해 주세요" }),
            rangeUnderflow: sample({ en: "Enter a stock of 0 or more", ko: "재고 수량을 0개 이상으로 입력해 주세요" }),
            rangeOverflow: sample({ en: "Enter a stock of 99,999 or less", ko: "재고 수량을 99,999개 이하로 입력해 주세요" }),
          },
        },
        { name: "taxFree", kind: "checkbox", label: sample({ en: "Tax-free product (no VAT)", ko: "면세 상품(부가세 없음)" }) },
      ],
    },
    {
      id: "schedule",
      legend: sample({ en: "Sale start", ko: "판매 시작" }),
      description: sample({ en: "Customers can buy it from this moment; until then it is hidden from your store.", ko: "이때부터 고객이 살 수 있어요. 그전에는 스토어에 보이지 않아요." }),
      fields: [
        {
          name: "saleDate",
          kind: "date",
          label: sample({ en: "Start date", ko: "시작일" }),
          placeholder: sample({ en: "Choose a date", ko: "날짜 선택" }),
          required: true,
          errors: { valueMissing: sample({ en: "Choose the date sales start", ko: "판매 시작일을 골라 주세요" }) },
        },
        {
          name: "saleTime",
          kind: "time",
          label: sample({ en: "Start time", ko: "시작 시각" }),
          description: sample({ en: "In 10-minute steps, Korea time.", ko: "10분 단위, 한국 시간이에요." }),
          required: true,
          minuteStep: 10,
          errors: { valueMissing: sample({ en: "Enter the time sales start, hour and minute", ko: "판매 시작 시각을 시와 분까지 입력해 주세요" }) },
        },
      ],
    },
    ...returns,
  ],
  newValues: {
    name: "",
    category: "",
    sku: "",
    description: "",
    price: null,
    stock: null,
    taxFree: false,
    saleDate: null,
    saleTime: null,
    returnAddress: blankAddress,
  },
  record: {
    id: "prd_20418",
    name: sample({ en: "Organic cotton crew-neck T-shirt, oatmeal", ko: "오가닉 코튼 라운드넥 반팔 티셔츠 오트밀" }),
    category: "clothing",
    sku: "TS-OC-0412",
    description: sample({
      en: "Midweight organic cotton jersey, 180 g/m². Relaxed fit; the model is 183 cm and wears L. Machine wash cold, inside out, and dry flat.",
      ko: "180g/m² 중간 두께의 오가닉 코튼 저지예요. 여유 있는 핏이고, 모델은 183cm에 L 사이즈를 입었어요. 찬물에 뒤집어 세탁하고 뉘어서 말려 주세요.",
    }),
    price: 29_000,
    stock: 140,
    taxFree: false,
    saleDate: "2026-12-15",
    saleTime: "10:00",
    returnAddress: { postcode: "04799", address: "서울특별시 성동구 성수이로 113", detail: "3층 반품 접수처" },
  },
};

/** For the stories: the worst real values, a typed value a field refuses, a change, and a value only the server refuses. */
export const samples = {
  /** The longest values a product can have: a 60-character name, a long description in one word. */
  longest: {
    name: sample({
      en: "Organic cotton crew-neck oversized tee, oatmeal, unisex XL",
      ko: "오가닉코튼라운드넥오버사이즈반팔티셔츠오트밀남녀공용XL빅사이즈한정수량특가기획세트상품",
    }),
    sku: "TS-OC-0412-OVERSIZED-XL-OATML",
    description: sample({
      en: "Midweight organic cotton jersey, 180 g/m², garment-dyed for a soft, lived-in feel from the first wear. Relaxed oversized fit with dropped shoulders; the model is 183 cm and wears XL. Machine wash cold, inside out, with similar colours, and dry flat out of direct sunlight to keep the shape and colour.",
      ko: "180g/m²중간두께의오가닉코튼저지를제품염색해서처음입을때부터부드럽고편안해요.어깨선이내려간여유있는오버사이즈핏이고모델은183cm에XL사이즈를입었어요.찬물에뒤집어비슷한색끼리세탁하고형태와색이유지되도록직사광선을피해뉘어서말려주세요.",
    }),
    price: 100_000_000,
    stock: 99_999,
  } satisfies Partial<Product>,
  /** A price typed with its currency, which the field refuses. */
  invalid: { name: "price", value: sample({ en: "29,000 won", ko: "29,000원" }) },
  /** A new stock count, typed before saving. */
  changed: { name: "stock", value: "120" },
  /** Another product already uses this seller code: only the server knows. */
  refused: {
    name: "sku",
    message: sample({ en: "Another product already uses this seller code. Enter a different one", ko: "다른 상품이 이미 쓰는 상품코드예요. 다른 코드를 입력해 주세요" }),
  },
} as const;
