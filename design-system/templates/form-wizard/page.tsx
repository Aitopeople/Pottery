import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { AddressResult } from "@/components/ui/address-field";
import type { BusinessVerifyResult } from "@/components/ui/business-number-field";
import { ErrorSummary } from "@/components/ui/error-summary";
import { PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast";
import { useFormat } from "@/components/ui/pottery-provider";
import { DiscardChanges } from "../shared/parts/DiscardChanges";
import type { FieldErrors } from "../shared/parts/form/types";
import { fieldId, validateField, type Draft } from "../shared/parts/validate";
import { ListError } from "../shared/parts/ListError";
import { SaveError } from "../shared/parts/SaveError";
import { SettingsLoading } from "../shared/parts/SettingsLoading";
import { contentIn, type Values } from "./content";
import { checkIdentity } from "./parts/BusinessIdentity";
import { ResumeNotice } from "./parts/ResumeNotice";
import { type ReviewSection, ReviewStep } from "./parts/ReviewStep";
import { StepBar } from "./parts/StepBar";
import { StepForm } from "./parts/StepForm";
import { fieldsOf, fromWizardDraft, orderOf, resumeIndex, showIdentity, showValue, stepOfField, toWizardDraft, validateStep } from "./parts/steps";
import type { WizardContent, WizardDraft, WizardResult } from "./parts/types";
import { WizardDone } from "./parts/WizardDone";
import { WizardSteps } from "./parts/WizardSteps";
import {
  backToReviewLabel,
  checkTitle,
  loadErrorBody,
  loadErrorTitle,
  loadingStatus,
  nextLabel,
  refusedNote,
  refusedTitle,
  savedForLaterToast,
  savingLabel,
  startedOverToast,
  stepOf,
  stepSaveFailed,
  submitFailed,
} from "./parts/words";

/**
 * Saves one step as people leave it (its `id`, or `"review"` when saved for later from the review): nothing when
 * it was kept, messages by field name when a value was refused. It throws when it could not be reached.
 */
export type SaveStep = (step: string, values: Values) => Promise<WizardResult>;
/** Sends every value at the end: nothing when it was taken, messages by field name when a value was refused. It throws when it could not be reached. */
export type SubmitValues = (values: Values) => Promise<WizardResult>;

export interface FormWizardProps {
  /** The task: its steps, their fields, rules and messages, the starting values and the page's words (content.ts). */
  content?: WizardContent<Values>;
  /** With a draft to load: `loading` before it arrives, `error` when it could not be loaded. */
  status?: "ready" | "loading" | "error";
  /** Load the draft again after an error. */
  onRetry?: () => void;
  /** Saves each step on Next, so the task can be left and resumed. Without it the values live on the page until they are sent. */
  saveStep?: SaveStep;
  /** Sends every value at the end. Passed in, so a story can pass one that never answers, fails or refuses a value. */
  submit: SubmitValues;
  /** A draft saved earlier (with `saveStep`): the page carries on from it and says so. */
  draft?: WizardDraft<Values>;
  /** Leave without finishing: the product goes back where people came from. Asked first when something typed is not saved. */
  onCancel?: () => void;
  /** After "Save and finish later" kept the values: the product goes back where people came from. */
  onSaveLater?: () => void;
  /** After the values were sent: the product moves on (from `WizardDone`'s button, or at once when there is none). */
  onDone?: (values: Values) => void;
  /** The product's address provider, for an `address` field. */
  searchAddress?: (query: string) => Promise<AddressResult[]>;
  /** The product's business lookup, for the Korean example's `BusinessIdentity`. */
  verifyBusiness?: (digits: string) => Promise<BusinessVerifyResult>;
}

/**
 * Form wizard: a setup task done once in a while, one step at a time. The frame is PageShell's: the task's name as
 * the h1, then, in one column no wider than `container.md`, the saved draft's notice (when resumed), the steps
 * (`WizardSteps`), the step's heading, the error summary (after Next found a problem), the step's sections, the
 * failure of a save or a send, and the step's buttons (`StepBar`). The last step is a review, not input.
 *
 * Next checks the step; with `saveStep` it saves the step too, so the task can be left and resumed. The values
 * are sent once, from the review; a value the service refuses goes back to its field, on its step, and the page
 * sends people there. Everything about the task comes from `content`. Needs a ToastProvider around the app.
 */
export function FormWizard({ content: given, status = "ready", onRetry = () => {}, ...props }: FormWizardProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  return (
    <PageShell width="md" title={content.task.title} description={content.task.description}>
      <div className="flex max-w-(--container-md) flex-col gap-lg">
        {status === "loading" ? (
          <SettingsLoading status={loadingStatus(f)} sections={content.steps[0].sections.map((s) => ({ legend: s.legend, fields: s.fields.length }))} />
        ) : status === "error" ? (
          <ListError title={loadErrorTitle(f)} description={loadErrorBody(f)} onRetry={onRetry} />
        ) : (
          // Mounted once the draft is here, so the steps start from it.
          <Wizard key={props.draft ? props.draft.savedAt.getTime() : "new"} content={content} {...props} />
        )}
      </div>
    </PageShell>
  );
}

type Pending = "next" | "later" | "submit" | null;

function Wizard({
  content,
  saveStep,
  submit,
  draft: saved,
  onCancel = () => {},
  onSaveLater = () => {},
  onDone = () => {},
  searchAddress,
  verifyBusiness,
}: Omit<FormWizardProps, "status" | "onRetry"> & { content: WizardContent<Values> }) {
  const f = useFormat();
  const toast = useToast();
  const review = content.steps.length;
  const titles = [...content.steps.map((s) => s.title), content.review.title];
  const start = useMemo(() => toWizardDraft(content, { ...content.initialValues, ...saved?.values }), [content, saved]);

  const [values, setValues] = useState<Draft>(start);
  /** Where a saved draft carries on from: the notice names it. */
  const [resumedAt] = useState(() => (saved ? resumeIndex(content, saved.step, start) : 0));
  const [index, setIndex] = useState(resumedAt);
  const [resumed, setResumed] = useState(Boolean(saved));
  /** The values last kept (saved, or as they started): leaving asks first only when the form differs from them. */
  const [kept, setKept] = useState(() => JSON.stringify(start));
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  /** The summary as of the last Next on this step: it changes when people press it again, not while they type. */
  const [summary, setSummary] = useState<{ id: string; message: string }[]>([]);
  const [presses, setPresses] = useState(0);
  /** Steps where Next was pressed: an empty field there is flagged when focus leaves it. */
  const [tried, setTried] = useState<Set<number>>(() => new Set());
  /** The summary shows a refusal from the service, not a rule the page checked. */
  const [refused, setRefused] = useState(false);
  /** Refusals from the service that no step holds. */
  const [unplaced, setUnplaced] = useState<string[]>([]);
  /** The step was opened from the review: its primary button goes back there. */
  const [fromReview, setFromReview] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [failed, setFailed] = useState<"save" | "submit" | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [done, setDone] = useState(false);

  const heading = useRef<HTMLHeadingElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  /** Focus goes to the step's heading after people move, unless an error summary takes it. */
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (summary.length === 0) heading.current?.focus();
  }, [index, summary.length]);
  useEffect(() => {
    if (done) doneHeading.current?.focus();
  }, [done]);

  const fieldStep = (name: string) => stepOfField(content, name);
  const needsAttention = titles.map((_, i) => i).filter((i) => i < review && orderOf(content, i).some((name) => errors[name as keyof Values]));

  /** Show a step's messages: under each field, and in the summary above the step. Other steps' messages stay. */
  const show = (step: number, found: FieldErrors<Values>, fromService = false) => {
    const names = orderOf(content, step);
    setErrors((e) => {
      const next = { ...e } as Record<string, string | undefined>;
      for (const name of names) next[name] = found[name as keyof Values];
      return next as FieldErrors<Values>;
    });
    setSummary(names.flatMap((name) => (found[name as keyof Values] ? [{ id: fieldId(name), message: found[name as keyof Values]! }] : [])));
    setRefused(fromService);
    setPresses((n) => n + 1);
  };

  const goTo = (step: number, options: { fromReview?: boolean } = {}) => {
    moved.current = true;
    setIndex(step);
    setSummary([]);
    setRefused(false);
    setFailed(null);
    if (options.fromReview !== undefined) setFromReview(options.fromReview);
  };

  const change = (name: string, value: unknown) => {
    setValues((v) => ({ ...v, [name]: value }));
    // A field already marked wrong is checked again as it changes, so the mark goes as soon as it is fixed.
    if (!errors[name as keyof Values]) return;
    const field = content.steps.flatMap(fieldsOf).find((item) => item.name === name);
    const regional = content.identity.find((i) => i.name === name);
    const message = field ? validateField(field, value) : regional ? checkIdentity(regional, value) : undefined;
    setErrors((e) => ({ ...e, [name]: message }));
  };

  /** A typed field is checked when focus leaves it; an empty one only once Next was pressed on the step, so tabbing through stays quiet. */
  const blur = (name: string) => {
    const field = content.steps.flatMap(fieldsOf).find((item) => item.name === name);
    if (!field) return;
    const message = validateField(field, values[name]);
    const empty = String(values[name] ?? "").trim() === "";
    if (empty && !tried.has(index) && !errors[field.name]) return;
    setErrors((e) => ({ ...e, [name]: message }));
  };

  /** Where Next goes from a step opened from the review: the next step that still needs a look, or the review. */
  const afterEdit = (from: number) => {
    for (let i = 0; i < review; i++) {
      if (i === from) continue;
      if (Object.keys(validateStep(content, i, values)).length || orderOf(content, i).some((name) => errors[name as keyof Values])) return i;
    }
    return review;
  };

  const next = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setFailed(null);
    if (index === review) return send();
    setTried((t) => new Set(t).add(index));
    const found = validateStep(content, index, values);
    if (Object.keys(found).length) return show(index, found);
    // The step passes its own rules. A value the service refused stays marked until it changes: the review and the
    // Stepper still point at it, and the service decides again when the values are sent.
    setSummary([]);
    setRefused(false);
    if (saveStep) {
      setPending("next");
      try {
        const result = await saveStep(content.steps[index].id, fromWizardDraft(content, values));
        if (result && "errors" in result) return show(index, result.errors as FieldErrors<Values>, true);
        setKept(JSON.stringify(values));
      } catch {
        return setFailed("save");
      } finally {
        setPending(null);
      }
    }
    if (fromReview) {
      const to = afterEdit(index);
      goTo(to, { fromReview: to !== review });
    } else goTo(index + 1);
  };

  const send = async () => {
    setUnplaced([]);
    // A restored review may lack a required value that was deliberately never persisted.
    for (let step = 0; step < review; step++) {
      const found = validateStep(content, step, values);
      if (!Object.keys(found).length) continue;
      setTried((tried) => new Set(tried).add(step));
      goTo(step, { fromReview: true });
      return show(step, found);
    }
    setPending("submit");
    const sent = fromWizardDraft(content, values);
    try {
      const result = await submit(sent);
      if (result && "errors" in result) {
        const entries = Object.entries(result.errors);
        const placed = entries.filter(([name]) => fieldStep(name) >= 0);
        setUnplaced(entries.filter(([name]) => fieldStep(name) < 0).map(([, message]) => message));
        if (placed.length === 0) return;
        // Every refused value goes to its field; people are sent to the first step that holds one.
        setErrors((e) => ({ ...e, ...Object.fromEntries(placed) }));
        const first = Math.min(...placed.map(([name]) => fieldStep(name)));
        goTo(first, { fromReview: true });
        const onStep = Object.fromEntries(placed.filter(([name]) => fieldStep(name) === first)) as FieldErrors<Values>;
        show(first, onStep, true);
        return;
      }
      setKept(JSON.stringify(values));
      if (content.done.next?.length) setDone(true);
      else {
        toast.add({ title: content.done.title, description: content.done.description });
        onDone(sent);
      }
    } catch {
      setFailed("submit");
    } finally {
      setPending(null);
    }
  };

  const back = () => (index === 0 ? cancel() : goTo(index - 1));
  const cancel = () => (JSON.stringify(values) === kept ? onCancel() : setConfirmLeave(true));

  const saveLater = async () => {
    if (!saveStep || pending) return;
    setFailed(null);
    setPending("later");
    try {
      const result = await saveStep(index === review ? "review" : content.steps[index].id, fromWizardDraft(content, values));
      if (result && "errors" in result) return show(index, result.errors as FieldErrors<Values>, true);
      setKept(JSON.stringify(values));
      toast.add({ title: savedForLaterToast(f) });
      onSaveLater();
    } catch {
      setFailed("save");
    } finally {
      setPending(null);
    }
  };

  const startOver = () => {
    setValues(toWizardDraft(content, content.initialValues));
    setErrors({});
    setUnplaced([]);
    setTried(new Set());
    setResumed(false);
    toast.add({ title: startedOverToast(f) });
    goTo(0, { fromReview: false });
  };

  if (done) {
    return (
      <WizardDone
        ref={doneHeading}
        title={content.done.title}
        description={content.done.description}
        next={content.done.next}
        action={content.done.action}
        onAction={() => onDone(fromWizardDraft(content, values))}
      />
    );
  }

  const step = content.steps[index];
  const reviewSections: ReviewSection[] = content.steps.map((s) => ({
    title: s.title,
    items: s.sections.flatMap((section) => [
      ...section.fields.map((field) => ({ name: field.name as string, label: field.label, value: showValue(f, content, field, values, fromWizardDraft(content, values)), error: errors[field.name] })),
      ...content.identity
        .filter((i) => i.step === s.id && i.section === section.id)
        .map((i) => ({ name: i.name as string, label: i.label, value: showIdentity(values[i.name]), error: errors[i.name] })),
    ]),
  }));
  const label = index === review ? content.submit.label : fromReview ? backToReviewLabel(f) : nextLabel(f, titles[index + 1]);
  const pendingLabel = index === review ? content.submit.pending : savingLabel(f);

  return (
    <>
      {resumed && saved && <ResumeNotice savedAt={saved.savedAt} step={titles[resumedAt]} onStartOver={startOver} />}
      <div className="rounded-lg bg-surface-subtle p-md">
        <WizardSteps titles={titles} current={index} needsAttention={needsAttention} onSelect={pending ? undefined : (i) => goTo(i, { fromReview: index === review || fromReview })} />
      </div>
      <form noValidate onSubmit={next} className="flex flex-col gap-lg">
        <div className="flex flex-col gap-2xs">
          <p className="text-label-sm font-medium text-primary-fg">{stepOf(f, index, titles.length)}</p>
          <h2 ref={heading} tabIndex={-1} className="text-heading-sm font-semibold text-fg focus:outline-none">
            {titles[index]}
          </h2>
          {(step ? step.description : content.review.description) && <p className="text-body-sm text-fg-subtle">{step ? step.description : content.review.description}</p>}
        </div>
        {summary.length > 0 && (
          <ErrorSummary key={index} errors={summary} focusKey={presses} title={checkTitle(f)} description={refused ? refusedNote(f) : undefined} />
        )}
        {step ? (
          <StepForm
            step={step}
            identity={content.identity.filter((i) => i.step === step.id)}
            values={values}
            errors={errors}
            onChange={change}
            onBlur={blur}
            disabled={pending !== null}
            searchAddress={searchAddress}
            verifyBusiness={verifyBusiness}
          />
        ) : (
          <ReviewStep sections={reviewSections} onEdit={(i) => goTo(i, { fromReview: true })} outcome={content.task.outcome} unplaced={unplaced} disabled={pending !== null} />
        )}
        {failed && <SaveError title={failed === "submit" ? refusedTitle(f) : undefined} description={failed === "save" ? stepSaveFailed(f) : submitFailed(f)} />}
        <StepBar
          label={label}
          pendingLabel={pendingLabel}
          pending={pending === "next" || pending === "submit"}
          first={index === 0}
          onBack={back}
          onSaveLater={saveStep && saveLater}
          savingLater={pending === "later"}
        />
      </form>
      <DiscardChanges open={confirmLeave} onOpenChange={setConfirmLeave} onDiscard={onCancel} />
    </>
  );
}
