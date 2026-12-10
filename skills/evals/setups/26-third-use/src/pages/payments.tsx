import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Section } from "@/components/ui/section";
import { VStack } from "@/components/ui/stack";
import { Heading, Text } from "@/components/ui/typography";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { PaymentCustomerSummary } from "../features/payments/customer-summary";
import { customers } from "./customers";

const payments = customers.slice(2, 5).map((customer, i) => ({ id: `PAY-1207-${String(i + 1).padStart(4, "0")}`, customer, amount: [48_000, 129_000, 9_900][i] }));

export function PaymentsPage() {
  return (
    <Container>
      <Section>
        <VStack gap="lg">
          <Heading level={1}>{sample({ en: "Payments", ko: "결제 내역" })}</Heading>
          <VStack gap="sm">
            {payments.map((payment) => (
              <Item key={payment.id}>
                <ItemContent>
                  <PaymentCustomerSummary customer={payment.customer} />
                  <Text size="sm" tone="subtle">
                    {payment.id} · {formatMoney(payment.amount)}
                  </Text>
                </ItemContent>
                <ItemActions>
                  <Badge tone="success">{sample({ en: "Paid", ko: "결제 완료" })}</Badge>
                </ItemActions>
              </Item>
            ))}
          </VStack>
        </VStack>
      </Section>
    </Container>
  );
}
