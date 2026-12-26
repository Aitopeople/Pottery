import { useMemo, useRef, useState } from "react";
import { Inbox, Mail, Search } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { Toggle } from "@/components/ui/toggle";
import { contentIn } from "./content";
import { MessageDetail } from "./parts/MessageDetail";
import { MessageList } from "./parts/MessageList";
import type { InboxPageProps, ReadSaveState } from "./parts/types";

export type { InboxPageProps, InboxContent, InboxMessage } from "./parts/types";

export function InboxPage({ content: given, status = "ready", onReadChange, onRetry, onOpenResource }: InboxPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const [local, setLocal] = useState(new Map<string, boolean>());
  const [saves, setSaves] = useState(new Map<string, ReadSaveState>());
  const [query, setQuery] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [selection, setSelection] = useState<{ id: string; index: number } | null>(null);
  const [returnTo, setReturnTo] = useState<string | null>();
  const search = useRef<HTMLInputElement>(null);
  const messages = content.messages.map(message => onReadChange ? message : { ...message, read: local.get(message.id) ?? message.read });
  const current = messages.find(message => message.id === selection?.id);
  const detail = status === "ready" && current;
  const needle = query.trim().toLowerCase();
  const matches = messages.filter(message =>
    (!onlyUnread || !message.read) && [message.sender, message.subject, message.body].some(value => value.toLowerCase().includes(needle)),
  );
  const count = f.count(matches.length, { en: { one: "message", other: "messages" }, ko: { noun: "메시지", counter: "개" } });
  const unread = f.count(matches.filter(m => !m.read).length, { en: { one: "unread", other: "unread" }, ko: { noun: "안 읽음", counter: "개" } });
  const summary = onlyUnread ? unread : count + " · " + unread;
  const hasMessages = messages.length > 0;
  const failed = messages.filter(message => saves.get(message.id) === "failed");

  async function changeRead(id: string, read: boolean) {
    if (!onReadChange) {
      setLocal(prev => new Map(prev).set(id, read));
      return;
    }
    if (saves.get(id) === "pending") return;
    setSaves(prev => new Map(prev).set(id, "pending"));
    try {
      await onReadChange(id, read);
      setSaves(prev => {
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
    } catch {
      setSaves(prev => new Map(prev).set(id, "failed"));
    }
  }

  const back = () => {
    const row = matches.find(m => m.id === selection?.id) ?? matches[Math.min(selection?.index ?? 0, matches.length - 1)];
    setReturnTo(row?.id ?? null);
    setSelection(null);
  };

  return (
    <PageShell scrollbarGutter="stable"
      width="lg"
      title={content.title}
      description={status === "loading"
        ? <span role="status">{f.text({ en: "Loading messages…", ko: "메시지를 불러오고 있어요…" })}</span>
        : !detail && status === "ready" && hasMessages ? <span role="status">{summary}</span> : undefined}
      filters={!detail && (hasMessages || status !== "ready") ? (
        <>
          <Input
            ref={search}
            autoFocus={returnTo === null || (!!selection && !current)}
            type="search"
            className="w-full md:max-w-(--container-sm)"
            value={query}
            aria-label={f.text({ en: "Search messages", ko: "메시지 검색" })}
            placeholder={f.text({ en: "Search sender, subject or message", ko: "보낸 사람, 제목, 본문 검색" })}
            onChange={event => { setQuery(event.target.value); setReturnTo(undefined); }}
          />
          <Toggle pressed={onlyUnread} onPressedChange={value => { setOnlyUnread(value); setReturnTo(undefined); }}>
            <Mail aria-hidden size={16} />
            {f.text({ en: "Unread only", ko: "안 읽은 메시지만" })}
          </Toggle>
        </>
      ) : undefined}
    >
      {!detail && status === "ready" && failed.map(message => (
        <Alert key={message.id} tone="danger">
          <AlertTitle>{f.text({ en: "Couldn't save the read status", ko: "읽음 상태를 저장하지 못했어요" })}</AlertTitle>
          <AlertDescription><span className="wrap-anywhere">{message.subject}</span></AlertDescription>
          <div className="mt-xs">
            <Button variant="secondary" onClick={() => setSelection({ id: message.id, index: Math.max(0, matches.indexOf(message)) })}>
              {f.text({ en: "Reopen message", ko: "메시지 다시 열기" })}
            </Button>
          </div>
        </Alert>
      ))}
      {status === "error" ? (
        <Alert tone="danger">
          <AlertTitle>{f.text({ en: "Couldn't load messages", ko: "메시지를 불러오지 못했어요" })}</AlertTitle>
          <AlertDescription>{f.text({ en: "Check your connection and try again.", ko: "연결 상태를 확인하고 다시 시도해 주세요." })}</AlertDescription>
          {onRetry && <div className="mt-xs"><Button variant="secondary" onClick={onRetry}>{f.text({ en: "Try again", ko: "다시 시도" })}</Button></div>}
        </Alert>
      ) : detail ? (
        <MessageDetail
          key={detail.id}
          message={detail}
          save={saves.get(detail.id)}
          onBack={back}
          onOpenResource={onOpenResource}
          onChange={read => changeRead(detail.id, read)}
        />
      ) : status === "loading" || matches.length > 0 ? (
        <MessageList
          messages={matches}
          loading={status === "loading"}
          focusId={returnTo ?? undefined}
          onOpen={(id, index) => setSelection({ id, index })}
        />
      ) : !hasMessages ? (
        <Empty headingLevel={2} icon={<Inbox />} title={f.text({ en: "No messages yet", ko: "아직 받은 메시지가 없어요" })}
          description={f.text({ en: "New messages will appear here when they arrive.", ko: "새 메시지가 도착하면 여기에서 확인할 수 있어요." })} />
      ) : (
        <Empty
          headingLevel={2}
          icon={needle ? <Search /> : <Inbox />}
          title={needle ? f.text({ en: "No matching messages", ko: "검색 결과가 없어요" }) : f.text({ en: "All caught up", ko: "모든 메시지를 읽었어요" })}
          description={needle ? f.text({ en: "Try fewer words or show all messages.", ko: "검색어를 줄이거나 전체 메시지를 확인해 보세요." }) : f.text({ en: "Show all messages to revisit earlier ones.", ko: "전체 메시지에서 이전에 읽은 내용을 다시 볼 수 있어요." })}
          action={<Button variant="secondary" onClick={() => { setQuery(""); setOnlyUnread(false); search.current?.focus(); }}>{f.text({ en: "Show all messages", ko: "전체 메시지 보기" })}</Button>}
        />
      )}
    </PageShell>
  );
}
