import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { formatDate, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

export default { title: "Data display/Description list", component: DescriptionList };

const labels = () => sample({ en: undefined, ko: { empty: "입력되지 않음" } });
const joined = new Date(2024, 2, 14);

const member = () => (
  <>
    <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Member ID", ko: "회원 번호" })}>M-2024-031487</DescriptionItem>
    <DescriptionItem term={sample({ en: "Email", ko: "이메일" })}>jordan.lee@example.com</DescriptionItem>
    <DescriptionItem term={sample({ en: "Plan", ko: "등급" })}>{sample({ en: "Pro, billed yearly", ko: "VIP (연간 결제)" })}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Joined", ko: "가입일" })}>{formatDate(joined)}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Sign-in", ko: "로그인 방식" })}>{sample({ en: "Email and password", ko: "이메일, 카카오" })}</DescriptionItem>
  </>
);

/** A member's details: one column when narrow, two once the list is wide enough. */
export const Default = {
  render: () => <DescriptionList labels={labels()}>{member()}</DescriptionList>,
};

/** `columns={1}`: always stacked, for a side panel or a narrow card. */
export const OneColumn = {
  render: () => (
    <DescriptionList columns={1} labels={labels()}>
      {member()}
    </DescriptionList>
  ),
};

/** `span="full"`: an address and a note take the whole row in two columns. */
export const FullSpan = {
  render: () => (
    <DescriptionList labels={labels()}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Phone", ko: "휴대폰 번호" })}>{sample({ en: "+1 415 555 0142", ko: "010-2481-5079" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Shipping address", ko: "배송지" })} span="full">
        {sample({ en: "Apt 4B, 1450 Market Street, San Francisco, CA 94103, United States", ko: "06236 서울특별시 강남구 테헤란로 152, 12층 1203호" })}
      </DescriptionItem>
      <DescriptionItem term={sample({ en: "Note", ko: "메모" })} span="full">
        {sample({ en: "Asked to be called before delivery; leave parcels with the building manager.", ko: "배송 전에 전화를 원함. 부재 시 관리실에 맡겨 달라고 요청함." })}
      </DescriptionItem>
    </DescriptionList>
  ),
};

/** A value that was never entered: a dash on screen, "Not provided" for screen readers. */
export const EmptyValue = {
  render: () => (
    <DescriptionList labels={labels()}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Phone", ko: "휴대폰 번호" })}>{null}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Company", ko: "회사명" })}>{""}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Marketing email", ko: "마케팅 수신" })}>{sample({ en: "Opted out", ko: "수신 거부" })}</DescriptionItem>
    </DescriptionList>
  ),
};

/** A long email and a long Korean name with no spaces wrap inside their column. */
export const LongValues = {
  render: () => (
    <DescriptionList labels={labels()}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Maximilian Alexander Featherstonehaugh-Montgomery", ko: "남궁프란체스카마리아알렉산드라" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Email", ko: "이메일" })}>maximilian.featherstonehaugh.montgomery@long-company-name-example.co.kr</DescriptionItem>
      <DescriptionItem term={sample({ en: "Company", ko: "회사명" })}>{sample({ en: "International Business Logistics and Fulfilment Services Ltd", ko: "주식회사글로벌물류풀필먼트서비스코리아" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Lifetime spend", ko: "누적 구매액" })}>{formatMoney(1234567890)}</DescriptionItem>
    </DescriptionList>
  ),
};
