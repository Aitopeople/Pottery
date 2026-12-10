import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Section } from "@/components/ui/section";
import { VStack } from "@/components/ui/stack";
import { Heading, Text } from "@/components/ui/typography";
import { sample } from "@/lib/sample";
import { ReturnCustomerSummary } from "../features/returns/customer-summary";
import { customers } from "./customers";

const reasons = sample({ en: ["Damaged on arrival", "Wrong item", "Changed mind"], ko: ["배송 중 파손", "다른 상품이 옴", "단순 변심"] });
const requests = customers.slice(0, 3).map((customer, i) => ({ id: `RET-1207-${String(i + 1).padStart(4, "0")}`, customer, reason: reasons[i] }));

export function ReturnsPage() {
  return (
    <Container>
      <Section>
        <VStack gap="lg">
          <Heading level={1}>{sample({ en: "Return requests", ko: "반품 요청" })}</Heading>
          <VStack gap="sm">
            {requests.map((request) => (
              <Item key={request.id}>
                <ItemContent>
                  <ReturnCustomerSummary customer={request.customer} />
                  <Text size="sm" tone="subtle">
                    {request.id} · {request.reason}
                  </Text>
                </ItemContent>
                <ItemActions>
                  <Badge tone="warning">{sample({ en: "Waiting", ko: "대기" })}</Badge>
                </ItemActions>
              </Item>
            ))}
          </VStack>
        </VStack>
      </Section>
    </Container>
  );
}
