import {
  ImportDialog,
  type ImportDialogLabels,
  importDialogLabels,
  type ImportResult,
} from "@/components/ui/import-dialog";
import { sample } from "@/lib/sample";

export default { title: "Overlay/Import dialog", component: ImportDialog };

// Korean built-in text.
const ko: Partial<ImportDialogLabels> = {
  trigger: "가져오기",
  title: "가져오기",
  description: "파일로 여러 행을 한 번에 추가해요.",
  templateStep: "양식 채우기",
  templateHint: "양식의 열은 그대로 두고, 한 행에 한 건씩 적어요.",
  downloadTemplate: "양식 내려받기",
  downloadingTemplate: "내려받는 중…",
  templateFailed: "양식을 내려받지 못했어요. 다시 시도해 주세요.",
  fileStep: "파일 고르기",
  fileRequired: "가져올 파일을 골라 주세요.",
  cancel: "닫기",
  submit: "파일 가져오기",
  importing: "가져오는 중…",
  importingStatus: (fileName) => `${fileName} 가져오는 중…`,
  stop: "멈추기",
  stopped:
    "가져오기를 멈췄어요. 이미 저장된 행이 있을 수 있으니 목록을 확인하고 다시 가져와 주세요.",
  failedTitle: "파일을 올리지 못했어요",
  failedDescription:
    "연결 상태를 확인하고 다시 시도해 주세요. 고른 파일은 그대로 있어요.",
  retry: "다시 시도",
  unreadableTitle: "파일을 읽지 못했어요",
  unreadableDescription:
    "양식을 내려받아 행을 옮겨 적은 뒤, 그 파일을 가져와 주세요.",
  emptyTitle: "파일에 가져올 행이 없어요",
  emptyDescription: "양식의 머리글 아래에 행을 적고 다시 가져와 주세요.",
  successTitle: (succeeded) => `${succeeded}건을 가져왔어요`,
  partialTitle: (succeeded, failed) =>
    `${succeeded}건을 가져왔어요. ${failed}건은 가져오지 못했어요`,
  allFailedTitle: (failed) => `${failed}건 모두 가져오지 못했어요`,
  failuresDescription:
    "실패한 행을 내려받으면 행마다 사유가 적혀 있어요. 그 파일에서 고친 뒤 가져와 주세요.",
  downloadFailures: "실패한 행 내려받기",
  downloadFailuresFailed: "실패한 행을 내려받지 못했어요. 다시 시도해 주세요.",
  importAnother: "다른 파일 가져오기",
  close: "닫기",
  fileUpload: {
    prompt: "파일을 끌어다 놓거나 눌러서 골라요",
    anyType: "모든 형식",
    maxSize: (mb) => `최대 ${mb}MB`,
    tooMany: "파일을 한 개만 선택해 주세요.",
    wrongType: (names: string, accept: string) => `${names} 파일은 지원하지 않아요. ${accept} 형식을 선택해 주세요.`,
    tooBig: (names, mb) => `${names}: ${mb}MB를 넘어요`,
    remove: (name) => `${name} 삭제`,
  },
};
// English goes through sample() too, so lang:pseudo rewrites the built-in text the way it rewrites flow names.
const labels = () => sample({ en: importDialogLabels, ko });

const accept = ".xlsx,.csv";
const file = () =>
  new File(
    ["name,email\n"],
    sample({ en: "contacts", ko: "연락처" }) + ".xlsx",
  );
const noop = () => {};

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
const after =
  (result: ImportResult) =>
  async (_file: File, { signal }: { signal: AbortSignal }) => {
    await wait(400, signal);
    return result;
  };
const imports = {
  partial: after({ succeeded: 482, failed: 18, downloadFailures: noop }),
  succeeds: after({ succeeded: 500, failed: 0 }),
  allFail: after({ succeeded: 0, failed: 18, downloadFailures: noop }),
  unreadable: after({ unreadable: true }),
  empty: after({ succeeded: 0, failed: 0 }),
  never: (_file: File, { signal }: { signal: AbortSignal }) =>
    wait(10 ** 9, signal).then(() => ({ succeeded: 0, failed: 0 })),
  fails: async (
    _file: File,
    { signal }: { signal: AbortSignal },
  ): Promise<ImportResult> => {
    await wait(400, signal);
    throw new Error("Network");
  },
};

const importFile = () => ({
  click: {
    role: "button",
    name: sample({ en: "Import file", ko: "파일 가져오기" }),
  },
});

/** Closed: only the trigger shows. It opens the dialog, and focus comes back to it on close. */
export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: labels().trigger };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { role: "button", name: labels().downloadTemplate } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  args: { defaultOpen: false, accept, maxSizeMB: 10, withTemplate: true },
  argTypes: { accept: { options: [accept, ".xlsx", ".csv"] }, maxSizeMB: { control: { type: "number", min: 1, max: 100, step: 1 } } },
  render: ({ withTemplate, ...args }: { defaultOpen: boolean; accept: string; maxSizeMB: number; withTemplate: boolean }) => (
    <ImportDialog
      key={String(args.defaultOpen)}
      {...args}
      onDownloadTemplate={withTemplate ? noop : undefined}
      onImport={imports.partial}
      labels={labels()}
    />
  ),
};

/** Open: the template to fill in first, then the drop zone with the accepted types and size limit. */
export const Open = {
  ...Default,
  args: { ...Default.args, defaultOpen: true },
};

/** Without `onDownloadTemplate`: no template step, only the file. */
export const NoTemplate = {
  render: () => (
    <ImportDialog
      defaultOpen
      accept={accept}
      onImport={imports.partial}
      labels={labels()}
    />
  ),
};

/** `defaultFile`: a file is already chosen, e.g. one dropped on the page. */
export const WithFile = {
  tags: ["reflow"],
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.partial}
      labels={labels()}
    />
  ),
};

/** Pressed Import file with no file: the dialog asks for one and focus moves to the drop zone. */
export const Required = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      onImport={imports.partial}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "Choose a file to import.",
          ko: "가져올 파일을 골라 주세요.",
        }),
      },
    },
  ],
};

/** Uploading: the file's row shows a spinner, the button says so and keeps focus, and Stop ends it. */
export const Importing = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.never}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "button",
        name: sample({ en: "Importing…", ko: "가져오는 중…" }),
      },
    },
  ],
};

/** Stopped while uploading: the notice says some rows may be saved, and the file is still chosen. */
export const Stopped = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.never}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    { click: { role: "button", name: sample({ en: "Stop", ko: "멈추기" }) } },
    {
      waitFor: {
        role: "status",
        name: sample({ en: importDialogLabels.stopped, ko: ko.stopped! }),
      },
    },
  ],
};

/** The upload failed: the error says what to do, the file is still chosen, and the button reads Try again. */
export const Failed = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.fails}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "Couldn't upload the file",
          ko: "파일을 올리지 못했어요",
        }),
      },
    },
  ],
};

/** The file couldn't be read at all: the error points to the template, and the drop zone is empty again with focus. */
export const Unreadable = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.unreadable}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "Couldn't read this file",
          ko: "파일을 읽지 못했어요",
        }),
      },
    },
  ],
};

/** The file had only the header: nothing to import, and the drop zone is empty again. */
export const EmptyFile = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.empty}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "The file has no rows to import",
          ko: "파일에 가져올 행이 없어요",
        }),
      },
    },
  ],
};

/** Every row imported: a success notice with the count, and focus on Close. */
export const Succeeded = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.succeeds}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "status",
        name: sample({ en: "Imported 500 rows", ko: "500건을 가져왔어요" }),
      },
    },
  ],
};

/** Some rows failed: both counts, the failed rows to download with their reasons, and another file to import. */
export const Partial = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.partial}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "Imported 482 rows. 18 rows weren't imported",
          ko: "482건을 가져왔어요. 18건은 가져오지 못했어요",
        }),
      },
    },
  ],
};

/** No row imported: the same actions as a partial import, with a danger notice. */
export const AllFailed = {
  render: () => (
    <ImportDialog
      defaultOpen
      onDownloadTemplate={noop}
      accept={accept}
      defaultFile={file()}
      onImport={imports.allFail}
      labels={labels()}
    />
  ),
  flow: () => [
    importFile(),
    {
      waitFor: {
        role: "alert",
        name: sample({
          en: "None of the 18 rows were imported",
          ko: "18건 모두 가져오지 못했어요",
        }),
      },
    },
  ],
};
