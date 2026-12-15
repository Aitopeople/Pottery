import { Button } from "@/components/ui/button";
import {
  ExportDialog,
  type ExportColumn,
  type ExportDialogLabels,
  exportDialogLabels,
  type ExportRequest,
} from "@/components/ui/export-dialog";
import { sample } from "@/lib/sample";

export default { title: "Overlay/Export dialog", component: ExportDialog };

// Korean built-in text.
const ko: Partial<ExportDialogLabels> = {
  trigger: "내보내기",
  title: "내보내기",
  description: "파일에 넣을 행과 열을 골라요.",
  scopeLegend: "행",
  scopes: {
    page: "이 페이지",
    filtered: "검색 결과 전체",
    selected: "선택한 행",
  },
  scopeCount: (count) => `${count}건`,
  columnsLegend: "열",
  allColumns: "모든 열",
  personal: "개인정보",
  columnsRequired: "열을 하나 이상 골라 주세요.",
  sensitiveLegend: "개인정보",
  sensitiveDescription:
    "파일에 개인정보가 들어가요. 내보낼 때마다 사유와 함께 기록돼요.",
  reason: "내보내는 사유",
  reasonPlaceholder: "예: 워크숍 출석부 작성",
  reasonRequired: "이 데이터를 내보내는 사유를 입력해 주세요.",
  password: "파일 비밀번호",
  passwordRule: "문자와 숫자를 섞어 8자 이상",
  passwordInvalid: "문자와 숫자를 섞어 8자 이상으로 정해 주세요.",
  passwordConfirm: "비밀번호 확인",
  passwordMismatch:
    "비밀번호가 서로 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.",
  cancel: "닫기",
  submit: (count) => `${count}건 내보내기`,
  exporting: "내보내는 중…",
  exportingStatus: (count) => `${count}건을 파일로 만들고 있어요…`,
  stop: "멈추기",
  stopped: "내보내기를 멈췄어요. 준비되면 다시 내보내요.",
  failedTitle: "파일을 만들지 못했어요",
  failedDescription:
    "연결 상태를 확인하고 다시 시도해 주세요. 고른 내용은 그대로 있어요.",
  retry: "다시 시도",
  doneTitle: (count) => `${count}건을 내보냈어요`,
  doneDescription: "파일은 브라우저의 다운로드 목록에 있어요.",
  donePassword: "파일을 열 때 정한 비밀번호를 입력해요.",
  downloadAgain: "다시 받기",
  close: "닫기",
};
// English goes through sample() too, so lang:pseudo rewrites the built-in text the way it rewrites flow names.
const labels = () => sample({ en: { ...exportDialogLabels, reasonPlaceholder: "For example, preparing a workshop attendance list" }, ko });

// Workshop registrations.
const scopes = [
  { value: "page", count: 20 },
  { value: "filtered", count: 1284 },
  { value: "selected", count: 3 },
];
const columns = (): ExportColumn[] => [
  {
    key: "registrationNo",
    label: sample({ en: "Registration ID", ko: "신청 번호" }),
  },
  { key: "registeredAt", label: sample({ en: "Registration date", ko: "신청일" }) },
  { key: "workshop", label: sample({ en: "Workshop", ko: "워크숍" }) },
  { key: "session", label: sample({ en: "Session", ko: "회차" }) },
  { key: "status", label: sample({ en: "Status", ko: "상태" }) },
  {
    key: "participant",
    label: sample({ en: "Participant name", ko: "참가자 이름" }),
    personal: true,
  },
  {
    key: "phone",
    label: sample({ en: "Phone number", ko: "연락처" }),
    personal: true,
  },
  {
    key: "email",
    label: sample({ en: "Email address", ko: "이메일 주소" }),
    personal: true,
    defaultSelected: false,
  },
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => (
        clearTimeout(t),
        reject(new DOMException("Aborted", "AbortError"))
      ),
    );
  });
const exports = {
  succeeds: async ({ signal }: ExportRequest) => wait(400, signal),
  never: ({ signal }: ExportRequest) => wait(10 ** 9, signal),
  fails: async ({ signal }: ExportRequest) => {
    await wait(400, signal);
    throw new Error("Network");
  },
};

const submit = (count: string) =>
  sample({ en: `Export ${count} rows`, ko: `${count}건 내보내기` });

/** Closed: only the trigger shows. It opens the dialog, and focus comes back to it on close. */
export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: labels().trigger };
    const dialog = { role: "dialog", name: labels().title, within: true };
    return [
      { press: "Tab" }, { expectFocus: trigger }, { press: "Enter" }, { expectFocus: dialog },
      { press: "Tab" }, { expectFocus: dialog }, { press: "Shift+Tab" }, { expectFocus: dialog },
      { press: "Escape" }, { expectFocus: trigger },
    ];
  },
  args: { defaultOpen: false, defaultScope: "selected", sensitive: false },
  argTypes: { defaultScope: { options: scopes.map((s) => s.value) } },
  render: ({ defaultOpen, defaultScope, sensitive }: { defaultOpen: boolean; defaultScope: string; sensitive: boolean }) => (
    <ExportDialog
      key={`${defaultOpen}-${defaultScope}`}
      defaultOpen={defaultOpen}
      defaultScope={defaultScope}
      sensitive={sensitive ? { reason: true, password: true } : undefined}
      scopes={scopes}
      columns={columns()}
      onExport={exports.succeeds}
      labels={labels()}
    />
  ),
};

/** Open, without `sensitive`: rows by scope with their counts, and columns with a parent checkbox. "Selected rows" is picked because it has rows. */
export const Open = {
  ...Default,
  keyboardFlow: () => {
    const dialog = { role: "dialog", name: labels().title, within: true };
    return [
      { press: "Tab" }, { expectFocus: dialog }, { press: "Shift+Tab" }, { expectFocus: dialog },
      { press: "Escape" }, { expectFocus: { role: "button", name: labels().trigger } },
    ];
  },
  args: { ...Default.args, defaultOpen: true },
};

/** `sensitive`: a personal-data column is checked, so the dialog asks why and for a file password with its rule. */
export const Sensitive = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      sensitive={{ reason: true, password: true }}
      onExport={exports.succeeds}
      labels={labels()}
    />
  ),
};

/** A scope with no rows can't be chosen: nothing is selected, so "Selected rows" is disabled and "This page" is picked. */
export const EmptyScope = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={[
        { value: "page", count: 20 },
        { value: "filtered", count: 1284 },
        { value: "selected", count: 0 },
      ]}
      columns={columns()}
      onExport={exports.succeeds}
      labels={labels()}
    />
  ),
};

/** Pressed Export with no reason and no password: each field says what to fix, and focus moves to the first one. */
export const Invalid = {
  tags: ["reflow"],
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      sensitive={{ reason: true, password: true }}
      onExport={exports.succeeds}
      labels={labels()}
    />
  ),
  flow: () => [
    { click: { role: "button", name: submit("3") } },
    {
      waitFor: {
        role: "textbox",
        name: sample({ en: "Why you're exporting", ko: "내보내는 사유" }),
      },
    },
  ],
};

/** Making the file: the fields lock, the button says so and keeps focus, and Stop ends it. */
export const Exporting = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      onExport={exports.never}
      labels={labels()}
    />
  ),
  flow: () => [
    { click: { role: "button", name: submit("3") } },
    {
      waitFor: {
        role: "button",
        name: sample({ en: "Exporting…", ko: "내보내는 중…" }),
      },
    },
  ],
};

/** Stopped while the file was being made: the dialog says so and focus is back on the button that exports again. */
export const Stopped = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      onExport={exports.never}
      labels={labels()}
    />
  ),
  flow: () => [
    { click: { role: "button", name: submit("3") } },
    { click: { role: "button", name: sample({ en: "Stop", ko: "멈추기" }) } },
    {
      waitFor: {
        role: "status",
        name: sample({
          en: "Stopped exporting. Export again when you're ready.",
          ko: "내보내기를 멈췄어요. 준비되면 다시 내보내요.",
        }),
      },
    },
  ],
};

/** The export failed: the error says what to do, every choice is kept, and the button reads Try again. */
export const Failed = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      onExport={exports.fails}
      labels={labels()}
    />
  ),
  flow: () => [
    { click: { role: "button", name: submit("3") } },
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "Couldn't make the file",
          ko: "파일을 만들지 못했어요",
        }),
      },
    },
  ],
};

/** Done after a reason and a password: how many rows went out, where the file is, and that it opens with the password. */
export const Done = {
  render: () => (
    <ExportDialog
      defaultOpen
      scopes={scopes}
      columns={columns()}
      sensitive={{ reason: true, password: true }}
      onExport={exports.succeeds}
      labels={labels()}
    />
  ),
  flow: () => [
    {
      fill: {
        label: sample({ en: "Why you're exporting", ko: "내보내는 사유" }),
        value: sample({
          en: "Workshop attendance list",
          ko: "워크숍 출석부 작성",
        }),
      },
    },
    {
      fill: {
        label: sample({ en: "File password", ko: "파일 비밀번호" }),
        value: "workshop2026",
      },
    },
    {
      fill: {
        label: sample({ en: "Confirm password", ko: "비밀번호 확인" }),
        value: "workshop2026",
      },
    },
    { click: { role: "button", name: submit("3") } },
    {
      waitFor: {
        role: "status",
        name: sample({ en: "Exported 3 rows", ko: "3건을 내보냈어요" }),
      },
    },
  ],
};

/** `trigger`: the product's own button opens the dialog, here a small one in a toolbar. */
export const CustomTrigger = {
  render: () => (
    <ExportDialog
      trigger={<Button size="sm" variant="ghost" />}
      scopes={scopes}
      columns={columns()}
      onExport={exports.succeeds}
      labels={sample({
        en: { trigger: "Export list" },
        ko: { ...ko, trigger: "목록 내보내기" },
      })}
    />
  ),
};
