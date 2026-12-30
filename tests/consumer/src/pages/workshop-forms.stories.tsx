import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFieldParts } from "@/components/ui/field";
import { FieldWarning } from "@/components/ui/field-warning";
import { FieldCount, countText } from "@/components/ui/field-count";
import { Autocomplete } from "@/components/ui/autocomplete";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { latestOptions } from "@/components/ui/combobox-request";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { FileUpload } from "@/components/ui/file-upload";
import { CopyButton } from "@/components/ui/copy-button";
import { PageJump } from "@/components/ui/pagination-controls";
import { sample } from "@/lib/sample";

const t = (en: string, ko: string) => sample({ en, ko });
const layout = "grid w-full min-w-0 max-w-md grid-cols-1 gap-sm wrap-anywhere";
const actions = "flex flex-wrap items-center gap-xs";
export default { title: "Pages/Workshop forms", component: Input };

function Registration() {
  const [value, edit] = useState("");
  const [result, report] = useState("");
  const [busy, saving] = useState(false);
  const [error, reject] = useState("");
  const composing = useRef(false);
  const request = useRef(0);
  const id = useId();
  const warn = !error && countText(value) > 10;
  const parts = useFieldParts({ description: true, error: !!error, describedBy: id + "-count" + (warn ? " " + id + "-warn" : "") });
  function change(text: string) {
    request.current++;
    edit(text);
    saving(false);
    report("");
    reject("");
  }
  return <form className={layout} onReset={() => change("")} onSubmit={event => {
    event.preventDefault();
    if (composing.current || busy) return;
    const ticket = ++request.current;
    saving(true);
    setTimeout(() => {
      if (request.current !== ticket) return;
      saving(false);
      if (!value.trim() || value.trim() === "Studio") reject(t("Choose a different title.", "다른 제목을 입력하세요."));
      else report(t("Saved", "저장됨"));
    }, 200);
  }}>
    <label {...parts.label}>{t("Title", "제목")}</label>
    <Input {...parts.control} value={value} onChange={e => change(e.target.value)}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }} />
    <p {...parts.description}>{t("Studio is already taken.", "Studio는 이미 사용 중입니다.")}</p>
    {warn && <FieldWarning id={id + "-warn"}>{t("Long titles may wrap. You can still save.", "긴 제목은 줄이 바뀔 수 있어요. 그대로 저장할 수 있습니다.")}</FieldWarning>}
    <FieldCount id={id + "-count"} value={value} limit={10} />
    {error && <p {...parts.error} role="alert" className="text-danger-fg">{error}</p>}
    <div className={actions}>
      <Button type="submit" disabled={busy} focusableWhenDisabled>{t("Save", "저장")}</Button>
      <Button type="reset" variant="secondary">{t("Reset", "초기화")}</Button>
    </div>
    <div role="status">{result}</div>
  </form>;
}
export const RegistrationForm = { render: () => <Registration /> };

function Locations() {
  const field = useRef<HTMLDivElement>(null);
  const [query, edit] = useState("");
  const [items, update] = useState<string[]>([]);
  const [phase, setPhase] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [chosen, choose] = useState<ComboboxOption | null>(null);
  const failed = useRef(false);
  const search = useMemo(() => latestOptions(async text => {
    // This local service can finish after cancellation.
    await new Promise(resolve => setTimeout(resolve, text.length === 1 ? 600 : 100));
    if (!failed.current && text === "retry") {
      failed.current = true;
      throw new Error("Offline");
    }
    return ["서울", "서울숲", "서초", "Seoul", "Seongsu", "Busan"].filter(
      city => text === "retry" || city.toLowerCase().startsWith(text.toLowerCase()));
  }, rows => { update(rows); setPhase("ready"); }, () => setPhase("failed")), []);
  useEffect(() => () => search.cancel(), [search]);
  function find(text: string) {
    update([]);
    setPhase("loading");
    void search.search(text);
  }
  return <div className={layout}>
    <Tabs defaultValue="suggest">
      <TabsList aria-label={t("Location", "장소")}>
        <TabsTab value="suggest">{t("Suggest", "검색")}</TabsTab>
        <TabsTab value="choose">{t("Choose", "선택")}</TabsTab>
      </TabsList>
      <TabsPanel value="suggest" className={layout}>
        <p>{t("Try Seoul or enter retry to simulate a failure.", "서울을 검색하거나 retry로 실패를 재현하세요.")}</p>
        <div ref={field}>
          <Autocomplete aria-label={t("Search places", "장소 검색")} value={query} onValueChange={edit}
            onQueryChange={find} items={items} filter={false} emptyText={phase === "ready" ? t("No matches", "검색 결과 없음") : ""} />
        </div>
        <div role="status" data-search-state={phase}>{phase === "loading" ? t("Searching", "검색 중") : phase === "failed" ?
          t("Search failed", "검색 실패") : phase === "ready" ? items.length + t(" results", "건") : ""}</div>
        {phase === "failed" && <Button onClick={() => {
          field.current?.querySelector("input")?.focus();
          find(query);
        }}>{t("Retry", "재시도")}</Button>}
      </TabsPanel>
      <TabsPanel value="choose">
        <Combobox aria-label={t("Venue", "수업 장소")} value={chosen} onValueChange={choose}
          options={items.map(label => ({ label, value: label }))} />
      </TabsPanel>
    </Tabs>
    <p>{t("Chosen venue", "선택한 장소")} · {chosen?.label ?? "—"}</p>
  </div>;
}
export const RemoteSearch = { render: () => <Locations /> };

type UploadState = "sending" | "failed" | "done";
function Attachments() {
  const [files, setFiles] = useState<File[]>([]);
  const [status, update] = useState(new Map<File, UploadState>());
  const requests = useRef(new Map<File, number>());
  useEffect(() => {
    const pending = requests.current;
    return () => pending.forEach(timer => clearTimeout(timer));
  }, []);
  function send(file: File, fail: boolean) {
    const timer = window.setTimeout(() => {
      if (requests.current.get(file) !== timer) return;
      requests.current.delete(file);
      update(previous => new Map(previous).set(file, fail ? "failed" : "done"));
    }, 800);
    requests.current.set(file, timer);
    update(previous => new Map(previous).set(file, "sending"));
  }
  return <div className={layout}>
    <p>{t("Example upload. The second file fails once.", "전송 예시입니다. 두 번째 파일은 처음에 실패합니다.")}</p>
    <FileUpload files={files} onFilesChange={setFiles} fileKey={file => file.name}
      onFilesDelta={({ added, removed }) => {
        for (const file of removed) {
          clearTimeout(requests.current.get(file));
          requests.current.delete(file);
        }
        update(previous => {
          const next = new Map(previous);
          removed.forEach(file => next.delete(file));
          return next;
        });
        added.forEach((file, i) => send(file, i === 1));
      }}
      renderFile={file => <div className="grid min-w-0 gap-xs wrap-anywhere">
        <span tabIndex={-1} className="focus-visible:outline-2 focus-visible:outline-focus">{file.name}</span>
        <span role="status">{status.get(file) === "done" ? t("Uploaded", "전송 완료") :
          status.get(file) === "failed" ? t("Upload failed", "전송 실패") : t("Uploading", "전송 중")}</span>
        {status.get(file) === "failed" && <Button size="sm" aria-label={t("Retry ", "재시도 ") + file.name}
          onClick={event => {
            event.currentTarget.parentElement?.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
            send(file, false);
          }}>{t("Retry", "재시도")}</Button>}
      </div>} />
  </div>;
}
export const Uploads = { render: () => <Attachments /> };

function ScheduleLink() {
  const [page, go] = useState(1);
  const [pending, lock] = useState(false);
  const link = "/schedule?page=" + page;
  return <div className={layout}>
    <div className={actions}>
      <PageJump label={t("Go to page", "페이지 이동")} page={page} pageCount={10} onPageChange={go}
        pending={pending} className="min-h-control-md rounded-sm border border-line-strong px-xs" />
      <Button size="sm" variant="secondary" aria-pressed={pending} onClick={() => lock(!pending)}>{t("Read only", "읽기 전용")}</Button>
    </div>
    <div className={actions}><code>{link}</code><CopyButton value={link} /></div>
  </div>;
}
export const CopyPage = { render: () => <ScheduleLink /> };
