import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";
import { Stat, StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

export default { title: "Layout/Page shell", component: PageShell };

const shellLabels = () => sample({ en: undefined, ko: { menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" } });
const statLabels = () => sample({ en: undefined, ko: { noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" } });

function Nav() {
  return (
    <Sidebar>
      <SidebarHeader>{sample({ en: "Order operations", ko: "주문 운영" })}</SidebarHeader>
      <SidebarContent aria-label={sample({ en: "Main", ko: "주 메뉴" })}>
        <SidebarGroup label={sample({ en: "Orders", ko: "주문" })}>
          <SidebarItem href="#" active>
            {sample({ en: "All orders", ko: "전체 주문" })}
          </SidebarItem>
          <SidebarItem href="#">{sample({ en: "Cancellations & returns", ko: "취소·반품" })}</SidebarItem>
          <SidebarItem href="#">{sample({ en: "Shipping status", ko: "배송 현황" })}</SidebarItem>
        </SidebarGroup>
        <SidebarGroup label={sample({ en: "Products", ko: "상품" })}>
          <SidebarItem href="#">{sample({ en: "Product list", ko: "상품 목록" })}</SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function Summary() {
  return (
    <Section aria-labelledby="page-shell-summary">
      <h2 id="page-shell-summary" className="mb-md text-heading-sm font-semibold text-fg">
        {sample({ en: "Today", ko: "오늘" })}
      </h2>
      <StatGroup label={sample({ en: "Today's orders", ko: "오늘 주문" })}>
        <Stat label={sample({ en: "Orders", ko: "주문" })} value={23} previous={19} labels={statLabels()} />
        <Stat label={sample({ en: "Revenue", ko: "매출" })} value={1840000} format="currency" previous={1520000} labels={statLabels()} />
        <Stat label={sample({ en: "Awaiting shipment", ko: "배송 대기" })} value={7} previous={4} goodWhen="down" labels={statLabels()} />
      </StatGroup>
    </Section>
  );
}

function Recent() {
  return (
    <Section aria-labelledby="page-shell-recent">
      <Card>
        <CardHeader>
          <CardTitle headingLevel={2} id="page-shell-recent">
            {sample({ en: "Recent orders", ko: "최근 주문" })}
          </CardTitle>
          <CardDescription>{sample({ en: "The orders table goes here.", ko: "주문 표가 들어갈 자리" })}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-body-sm text-fg-subtle">{sample({ en: "ORD-1207-0001 · Olivia Park · ₩48,000", ko: "ORD-1207-0001 · 김하늘 · 48,000원" })}</p>
        </CardContent>
      </Card>
    </Section>
  );
}

const title = () => sample({ en: "Orders", ko: "주문 운영" });
const description = () => sample({ en: "23 orders today", ko: "오늘 들어온 주문 23건" });
const newOrder = () => <Button>{sample({ en: "New order", ko: "주문 등록" })}</Button>;

/** One column: header, then the sections. */
export const Default = {
  render: () => (
    <PageShell title={title()} description={description()} actions={newOrder()}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** Navigation beside the content from lg up; below lg it opens from the menu button before the title. */
export const WithSidebar = {
  render: () => (
    <PageShell title={title()} description={description()} actions={newOrder()} sidebar={<Nav />} labels={shellLabels()}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** One row of page-wide filters under the header. */
export const WithFilters = {
  render: () => (
    <PageShell
      title={title()}
      description={description()}
      actions={newOrder()}
      filters={
        <>
          <div className="grow basis-[14rem]">
            <Input type="search" aria-label={sample({ en: "Search orders", ko: "주문 검색" })} placeholder={sample({ en: "Order number or customer", ko: "주문번호나 고객 이름" })} />
          </div>
          <div className="basis-[12rem]">
            <NativeSelect aria-label={sample({ en: "Status", ko: "상태" })} defaultValue="all">
              <option value="all">{sample({ en: "All statuses", ko: "모든 상태" })}</option>
              <option value="paid">{sample({ en: "Paid", ko: "결제 완료" })}</option>
              <option value="shipped">{sample({ en: "Shipped", ko: "배송 중" })}</option>
            </NativeSelect>
          </div>
        </>
      }
    >
      <Recent />
    </PageShell>
  ),
};

/** `width="default"`: content up to container.2xl, centred. */
export const WidthDefault = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "Content up to 86rem wide", ko: "내용 폭은 최대 86rem" })}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** `width="wide"`: no max width, gutters kept. For wide tables and boards. */
export const WidthWide = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "No max width, with gutters", ko: "최대 폭 없이, 좌우 여백은 둔다" })} width="wide">
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** `width="full"`: content edge to edge; the header and filters keep their gutters. */
export const WidthFull = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "Content edge to edge", ko: "내용을 가장자리까지" })} width="full">
      <Section aria-label={sample({ en: "Delivery map", ko: "배송 지도" })}>
        <div className="flex h-[16rem] items-center justify-center border-y border-line bg-surface-muted text-body-sm text-fg-subtle">{sample({ en: "Delivery map", ko: "배송 지도" })}</div>
      </Section>
    </PageShell>
  ),
};

/** `width="narrow"`: the header and the content share one centred column of container.sm. For a page that is one short form. */
export const WidthNarrow = {
  render: () => (
    <PageShell
      title={sample({ en: "Reset your password", ko: "비밀번호 재설정" })}
      description={sample({ en: "Enter the email you sign in with and we'll send you a reset link.", ko: "로그인에 쓰는 이메일을 입력하면 재설정 링크를 보내 드려요." })}
      width="narrow"
    >
      <Section aria-label={sample({ en: "Reset link", ko: "재설정 링크" })}>
        <form className="flex flex-col gap-md" onSubmit={(event) => event.preventDefault()}>
          <Field>
            <FieldLabel>{sample({ en: "Email", ko: "이메일" })}</FieldLabel>
            <Input type="email" autoComplete="email" />
          </Field>
          <div>
            <Button type="submit">{sample({ en: "Send reset link", ko: "재설정 링크 보내기" })}</Button>
          </div>
        </form>
      </Section>
    </PageShell>
  ),
};

/** A long title wraps; the actions stay beside it while there is room, then move under it. */
export const LongTitle = {
  render: () => (
    <PageShell
      title={sample({ en: "Cancellations and returns awaiting a decision from the operations team this week", ko: "이번 주 운영팀 결정을 기다리는 취소·반품 요청과 교환 요청 전체 목록" })}
      description={sample({ en: "Requests older than 3 days are listed first", ko: "3일이 지난 요청을 먼저 보여 준다" })}
      actions={<Button variant="secondary">{sample({ en: "Export", ko: "내보내기" })}</Button>}
      sidebar={<Nav />}
      labels={shellLabels()}
    >
      <Recent />
    </PageShell>
  ),
};

/** Several actions wrap onto more lines under the title instead of pushing the page sideways. */
export const ManyActions = {
  render: () => (
    <PageShell
      title={title()}
      description={description()}
      actions={
        <>
          <Button variant="ghost">{sample({ en: "Print invoices", ko: "송장 출력" })}</Button>
          <Button variant="secondary">{sample({ en: "Export to spreadsheet", ko: "엑셀로 내보내기" })}</Button>
          <Button variant="secondary">{sample({ en: "Bulk status change", ko: "상태 일괄 변경" })}</Button>
          <Button>{sample({ en: "New order", ko: "주문 등록" })}</Button>
        </>
      }
    >
      <Recent />
    </PageShell>
  ),
};
