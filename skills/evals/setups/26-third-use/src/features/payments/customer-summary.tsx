import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { HStack, VStack } from "@/components/ui/stack";
import { Text } from "@/components/ui/typography";
import { formatCount } from "@/lib/format";
import { GRADE, type Customer } from "../../pages/customers";

/** One-off for the payments screen (see .pottery/extensions.md): the paying customer, at a glance. */
export function PaymentCustomerSummary({ customer }: { customer: Customer }) {
  return (
    <HStack gap="sm" align="center">
      <Avatar name={customer.name} size="sm" decorative />
      <VStack gap="none">
        <HStack gap="xs" align="center">
          <Text size="sm">{customer.name}</Text>
          <Badge tone={GRADE[customer.grade].tone}>{GRADE[customer.grade].label}</Badge>
        </HStack>
        <Text size="label" tone="subtle">
          {formatCount(customer.orders, { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } })}
        </Text>
      </VStack>
    </HStack>
  );
}
