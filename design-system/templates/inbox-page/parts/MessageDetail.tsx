import { useState } from "react";
import { ArrowLeft, ArrowRight, Mail, MailOpen } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HStack, VStack } from "@/components/ui/stack";
import { formatDateTime } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { InboxMessage, InboxPageProps, ReadSaveState } from "./types";

export function MessageDetail({ message, save, onBack, onChange, onOpenResource }: {
  message: InboxMessage;
  save?: ReadSaveState;
  onBack: () => void;
  onChange: (read: boolean) => Promise<void>;
  onOpenResource?: InboxPageProps["onOpenResource"];
}) {
  const [expanded, setExpanded] = useState(false);
  const { read, resource } = message;
  const pending = save === "pending";

  return (
    <VStack gap="md" className="mx-auto w-full max-w-(--container-md)">
      <HStack wrap justify="between" gap="sm">
        <Button variant="ghost" onClick={onBack} autoFocus>
          <ArrowLeft aria-hidden size={16} />
          {sample({ en: "Back to messages", ko: "목록으로 돌아가기" })}
        </Button>
        <Button variant="secondary" onClick={() => onChange(!read)} disabled={pending} focusableWhenDisabled>
          {read ? <Mail aria-hidden size={16} /> : <MailOpen aria-hidden size={16} />}
          {pending ? sample({ en: "Saving…", ko: "저장 중…" }) : read
            ? sample({ en: "Mark as unread", ko: "안 읽음으로 표시" })
            : sample({ en: "Mark as read", ko: "읽음으로 표시" })}
        </Button>
      </HStack>
      {save === "failed" && (
        <Alert tone="danger">
          <AlertTitle>{sample({ en: "Couldn't save the read status. Try marking the message again.", ko: "읽음 상태를 저장하지 못했어요. 위 버튼을 다시 눌러 주세요." })}</AlertTitle>
        </Alert>
      )}
      <Card variant="flat">
        <CardHeader>
          <CardTitle headingLevel={2}><span className="wrap-anywhere">{message.subject}</span></CardTitle>
        </CardHeader>
        <HStack gap="sm">
          <Avatar decorative name={message.sender} />
          <VStack gap="3xs" className="min-w-0">
            <p className="text-body-sm font-medium wrap-anywhere">{message.sender}</p>
            <time className="text-label-sm text-fg-subtle" dateTime={message.receivedAt}>{formatDateTime(new Date(message.receivedAt))}</time>
          </VStack>
        </HStack>
        <CardContent>
          <p className="border-t border-line pt-lg text-body-md whitespace-pre-line wrap-anywhere">{message.body}</p>
        </CardContent>
        {resource && (onOpenResource || resource.description) && (
          <VStack gap="sm" align="start">
            <Button aria-expanded={onOpenResource ? undefined : expanded} onClick={() => onOpenResource ? onOpenResource(message) : setExpanded(!expanded)}>
              {resource.label}
              {onOpenResource && <ArrowRight aria-hidden size={16} />}
            </Button>
            {expanded && !onOpenResource && <p className="rounded-md bg-surface-muted p-md text-body-sm wrap-anywhere">{resource.description}</p>}
          </VStack>
        )}
      </Card>
      <span role="status" className="sr-only">{read ? sample({ en: "Read", ko: "읽음" }) : sample({ en: "Unread", ko: "안 읽음" })}</span>
    </VStack>
  );
}
