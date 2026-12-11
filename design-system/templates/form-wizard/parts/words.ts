import { formatDate } from "@/lib/format";
import { sample } from "@/lib/sample";

/*
 * The page's own sentences, written from what content.ts calls the steps. They are here, not inline, because the
 * stories' flows find buttons and headings by the same words: a flow that presses "Next: Payout account" through
 * these functions still finds it after content.ts is rewritten for another task.
 */

/** Built-in words of the Stepper, in the page's language. */
export const stepperLabels = () => sample({ en: { complete: "Completed", error: "Needs attention" }, ko: { complete: "완료", error: "확인 필요" } });

/** Above each step's title: "Step 2 of 4". */
export const stepOf = (index: number, total: number) => sample({ en: `Step ${index + 1} of ${total}`, ko: `${total}단계 중 ${index + 1}단계` });

/** The primary button of every step but the last: it names where it goes. */
export const nextLabel = (title: string) => sample({ en: `Next: ${title}`, ko: `다음: ${title}` });
/** The primary button of a step opened from the review: it goes straight back there. */
export const backToReviewLabel = () => sample({ en: "Back to review", ko: "확인으로 돌아가기" });
/** The primary button while a step is saved. */
export const savingLabel = () => sample({ en: "Saving…", ko: "저장하는 중…" });

/** The secondary button: the step before, or, on the first step, leaving the task. */
export const backLabel = () => sample({ en: "Back", ko: "이전" });
export const cancelLabel = () => sample({ en: "Cancel", ko: "취소" });

/** The quiet button that keeps what was typed and leaves (only with `saveStep`). */
export const saveLaterLabel = () => sample({ en: "Save and finish later", ko: "저장하고 나중에 하기" });
export const savedForLaterToast = () => sample({ en: "Saved. You can finish this later", ko: "저장했어요. 나중에 이어서 할 수 있어요" });

/** A review section's button: "Edit Payout account". Its visible text is "Edit"; the step's name is for screen readers. */
export const editLabel = (title: string) => sample({ en: `Edit ${title}`, ko: `${title} 수정` });

/** The error summary's title on a step. */
export const checkTitle = () => sample({ en: "Check what you entered", ko: "입력한 내용을 확인해 주세요" });

/** Said with the error summary when the values were sent and a value came back refused. */
export const refusedNote = () =>
  sample({
    en: "Nothing was sent yet. Fix this value, then go back to review and send again.",
    ko: "아직 보내지 않았어요. 이 값을 고친 뒤 확인으로 돌아가서 다시 보내 주세요.",
  });

/** On the review, the steps that hold a value to look at again. */
export const reviewErrorsTitle = (count: number) =>
  sample({ en: count === 1 ? "One step needs another look" : `${count} steps need another look`, ko: `다시 확인할 단계가 ${count}개 있어요` });

/** The review's alert for a refusal the page cannot place on a field. */
export const refusedTitle = () => sample({ en: "Couldn't send yet", ko: "아직 보내지 못했어요" });

/** `SaveError`'s description when a step could not be saved, and when the values could not be sent. */
export const stepSaveFailed = () =>
  sample({
    en: "The connection to the server was lost. What you entered is still here, so try again.",
    ko: "서버와 연결이 끊겼어요. 입력한 내용은 그대로 있으니 다시 시도해 주세요.",
  });
export const submitFailed = () =>
  sample({
    en: "The connection to the server was lost, so nothing was sent. Everything you entered is still here; try sending again.",
    ko: "서버와 연결이 끊겨서 아무것도 보내지 않았어요. 입력한 내용은 모두 그대로 있으니 다시 보내 주세요.",
  });

/** The resumed draft's notice. */
export const resumedTitle = () => sample({ en: "Picking up where you left off", ko: "저장해 둔 곳부터 이어서 해요" });
export const resumedBody = (savedAt: Date, step: string) =>
  sample({
    en: `You saved this on ${formatDate(savedAt, "long")}. What you entered is kept, so carry on from ${step}.`,
    ko: `${formatDate(savedAt, "long")}에 저장했어요. 입력한 내용은 그대로 있으니 ${step}부터 이어서 하면 돼요.`,
  });
export const startOverLabel = () => sample({ en: "Start over", ko: "처음부터 다시 하기" });
export const startedOverToast = () => sample({ en: "Started over from the first step", ko: "첫 단계부터 다시 시작했어요" });

/** While a saved draft loads, and when it could not be loaded. */
export const loadingStatus = () => sample({ en: "Loading what you saved", ko: "저장해 둔 내용을 불러오고 있어요" });
export const loadErrorTitle = () => sample({ en: "Couldn't load what you saved", ko: "저장해 둔 내용을 불러오지 못했어요" });
export const loadErrorBody = () =>
  sample({ en: "The connection to the server was lost. Check your network and try again.", ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요." });

/** A checkbox's value on the review. */
export const yesNo = (on: boolean) => (on ? sample({ en: "Yes", ko: "예" }) : sample({ en: "No", ko: "아니요" }));
