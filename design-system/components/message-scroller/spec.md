# Message Scroller

Follows new messages only while the reader is at the bottom. If they have scrolled up to read, it keeps their position and shows a jump button. New messages are announced through aria-live.

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `labels={{ jumpToLatest: "새 메시지로 이동" }}`.
