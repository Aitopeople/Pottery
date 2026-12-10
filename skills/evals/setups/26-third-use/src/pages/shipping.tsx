import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Section } from "@/components/ui/section";
import { VStack } from "@/components/ui/stack";
import { Heading } from "@/components/ui/typography";
import { sample } from "@/lib/sample";
import { customers } from "./customers";

const places = sample({ en: ["Seoul hub", "Out for delivery", "Busan hub"], ko: ["서울 허브", "배송 출발", "부산 허브"] });
const shipments = customers.slice(3, 6).map((customer, i) => ({ id: `SHP-1207-${String(i + 1).padStart(4, "0")}`, customer, place: places[i] }));

export function ShippingPage() {
  return (
    <Container>
      <Section>
        <VStack gap="lg">
          <Heading level={1}>{sample({ en: "Shipments", ko: "배송 현황" })}</Heading>
          <VStack gap="sm">
            {shipments.map((shipment) => (
              <Item key={shipment.id}>
                <ItemContent>
                  <ItemTitle>{shipment.id}</ItemTitle>
                  <ItemDescription>{shipment.place}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge tone="info">{sample({ en: "Shipping", ko: "배송 중" })}</Badge>
                </ItemActions>
              </Item>
            ))}
          </VStack>
        </VStack>
      </Section>
    </Container>
  );
}
