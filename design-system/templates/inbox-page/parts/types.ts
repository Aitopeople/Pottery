export interface InboxMessage {
  id: string;
  sender: string;
  subject: string;
  body: string;
  /** ISO 8601 timestamp with offset. */
  receivedAt: string;
  read: boolean;
  resource?: { label: string; description?: string };
}

export interface InboxContent {
  title: string;
  messages: readonly InboxMessage[];
}

export type ReadSaveState = "pending" | "failed";

export interface InboxPageProps {
  content?: InboxContent;
  status?: "loading" | "ready" | "error";
  onRetry?: () => void;
  /** Controlled mode. Update content.messages on success and reject on failure. */
  onReadChange?: (id: string, read: boolean) => void | Promise<void>;
  /** Open the authorized destination for this message. Otherwise show its description inline. */
  onOpenResource?: (message: InboxMessage) => void;
}
