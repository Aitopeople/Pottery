import { ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { HStack, VStack } from "@/components/ui/stack";
import type { InboxMessage } from "./types";

export function MessageList({ messages, loading, onOpen, focusId }: {
  messages: InboxMessage[];
  loading: boolean;
  onOpen: (id: string, index: number) => void;
  focusId?: string;
}) {
  const f = useFormat();
  if (loading) {
    return (
      <VStack gap="lg" aria-busy="true">
        {[0, 1, 2, 3].map((key) => (
          <HStack key={key}>
            <Skeleton shape="circle" className="size-(--spacing-control-md) shrink-0" />
            <VStack gap="xs" className="flex-1">
              <Skeleton className="h-(--spacing-sm) w-1/4" />
              <Skeleton className="h-(--spacing-md) w-1/2" />
              <Skeleton className="h-(--spacing-sm) w-3/4" />
            </VStack>
          </HStack>
        ))}
      </VStack>
    );
  }

  return (
    <ul className="divide-y divide-line-subtle border-y border-line">
      {messages.map((message, index) => (
        <li key={message.id} className={message.read ? undefined : "bg-surface-subtle"}>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => onOpen(message.id, index)}
            autoFocus={message.id === focusId}
          >
            <span className="flex w-full min-w-0 items-center gap-sm py-sm text-start">
              <span className="hidden md:flex"><Avatar name={message.sender} decorative /></span>
              <span className="flex min-w-0 flex-1 flex-col gap-2xs">
                <span className="flex flex-wrap items-center gap-xs text-label-sm text-fg-subtle">
                  <span className="wrap-anywhere">{message.sender}</span>
                  {!message.read && <Badge tone="primary">{f.text({ en: "Unread", ko: "안 읽음" })}</Badge>}
                  <time dateTime={message.receivedAt} className="ms-auto">{f.date(new Date(message.receivedAt), "short")}</time>
                </span>
                <span className={message.read ? "text-body-md font-regular" : "text-body-md font-semibold"}>{message.subject}</span>
                <span aria-hidden className="line-clamp-1 text-body-sm font-regular text-fg-subtle">{message.body}</span>
              </span>
              <ChevronRight aria-hidden size={16} className="shrink-0 text-fg-subtle rtl:rotate-180" />
            </span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
