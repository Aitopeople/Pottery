import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { formatDate } from "@/lib/format";
import { sample } from "@/lib/sample";

export default { title: "Data display/Description list", component: DescriptionList };

const labels = () => sample({ en: undefined, ko: { empty: "입력되지 않음" } });
const joined = new Date(2024, 2, 14);

const member = () => (
  <>
    <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Member ID", ko: "회원 번호" })}>M-2024-031487</DescriptionItem>
    <DescriptionItem term={sample({ en: "Email", ko: "이메일" })}>jordan.lee@example.com</DescriptionItem>
    <DescriptionItem term={sample({ en: "Role", ko: "역할" })}>{sample({ en: "Editor", ko: "편집자" })}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Joined", ko: "가입일" })}>{formatDate(joined)}</DescriptionItem>
    <DescriptionItem term={sample({ en: "Sign-in", ko: "로그인 방식" })}>{sample({ en: "Email and password", ko: "이메일과 비밀번호" })}</DescriptionItem>
  </>
);

/** A member's details: one column when narrow, two once the list is wide enough. */
export const Default = {
  args: { columns: "auto" },
  argTypes: { columns: { options: ["auto", 1] } },
  render: ({ columns }: { columns: "auto" | 1 }) => <DescriptionList columns={columns} labels={labels()}>{member()}</DescriptionList>,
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
  args: Default.args,
  argTypes: Default.argTypes,
  render: ({ columns }: { columns: "auto" | 1 }) => (
    <DescriptionList columns={columns} labels={labels()}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Phone", ko: "휴대폰 번호" })}>{sample({ en: "+1 415 555 0142", ko: "010-2481-5079" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Address", ko: "주소" })} span="full">
        {sample({ en: "Apt 4B, 1450 Market Street, San Francisco, CA 94103, United States", ko: "06236 서울특별시 강남구 테헤란로 152, 12층 1203호" })}
      </DescriptionItem>
      <DescriptionItem term={sample({ en: "Note", ko: "메모" })} span="full">
        {sample({ en: "Please email me if I miss your call.", ko: "전화를 받지 못하면 이메일을 보내 주세요." })}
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
      <DescriptionItem term={sample({ en: "Email notifications", ko: "이메일 알림" })}>{sample({ en: "Opted out", ko: "수신 거부" })}</DescriptionItem>
    </DescriptionList>
  ),
};

/** A long email and a long Korean name with no spaces wrap inside their column. */
export const LongValues = {
  render: () => (
    <DescriptionList labels={labels()}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Maximilian Alexander Featherstonehaugh-Montgomery", ko: "남궁프란체스카마리아알렉산드라" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Email", ko: "이메일" })}>maximilian.featherstonehaugh.montgomery@long-company-name-example.co.kr</DescriptionItem>
      <DescriptionItem term={sample({ en: "Company", ko: "회사명" })}>{sample({ en: "International Institute for Digital Media and Communication", ko: "국제디지털미디어커뮤니케이션연구소" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Office address", ko: "사무실 주소" })}>{sample({ en: "Suite 1203, 1450 Market Street, San Francisco, CA 94103", ko: "서울특별시 강남구 테헤란로 152, 12층 1203호" })}</DescriptionItem>
    </DescriptionList>
  ),
};

export const CustomTracks = {
  tags: ["reflow"],
  render: () => <DescriptionList gridClassName="grid-cols-1 @min-[50rem]:grid-cols-3" labels={labels()}>{member()}</DescriptionList>,
};
