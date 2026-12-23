import { useMemo } from "react";
import { MaskedValue } from "@/components/ui/masked-value";
import { useFormat } from "@/components/ui/pottery-provider";
import type { Format } from "@/lib/format";

/** The column's header. Only the Korean example has the column: its values come from `content.contacts`. */
export const contactHeader = (f: Format) => f.text({ en: "Phone", ko: "휴대폰" });

export interface MemberContactProps {
  /** The member's name: it names the value's group ("Jimin Lee's phone"), so each row's Show button is told apart by where it sits. */
  name: string;
  /** What shows while hidden: "010-****-7730". The page is never given more than this. */
  masked: string;
  /** Asks the server for the full value: `null` when this person may not see it. Without it there is only the masked one. */
  reveal?: () => Promise<string | null>;
}

/** MaskedValue mounts this only once a reveal was allowed, so the answer is there to read. */
const Full = ({ answer }: { answer: { value: string } }) => <>{answer.value}</>;

/**
 * An example of a regional part: a Korean team's phone numbers, masked until a person asks to see one. The full
 * number is not in the page before that: the server checks permission and answers it, for this one reveal. It
 * comes from `f.text({ en: [], ko: [...] })` in content.ts, so English pages have no such column; replace or
 * delete it with your own rules for personal data.
 */
export function MemberContact({ name, masked, reveal }: MemberContactProps) {
  const f = useFormat();
  // MaskedValue takes a new `value` as another record and hides it, so the element stays while its answer arrives.
  const [answer, full] = useMemo(() => {
    const answer = { value: "" };
    return [answer, <Full key={masked} answer={answer} />] as const;
  }, [masked]);
  const hidden = f.text({ en: "Hidden", ko: "가려져 있음" });
  if (!reveal) {
    return (
      <span className="text-body-sm whitespace-nowrap tabular-nums">
        <span aria-hidden>{masked}</span>
        <span className="sr-only">{hidden}</span>
      </span>
    );
  }
  const term = contactHeader(f);
  return (
    <MaskedValue
      name={f.text({ en: `${name}'s ${term.toLowerCase()}`, ko: `${name}의 ${term}` })}
      value={full}
      masked={masked}
      onReveal={async () => {
        const value = await reveal();
        if (value === null) return false;
        // eslint-disable-next-line react-hooks/immutability -- a box MaskedValue reads when it next shows `full`; state would hide the value again
        answer.value = value;
        return true;
      }}
      onHide={() => {
        // eslint-disable-next-line react-hooks/immutability -- as above
        answer.value = "";
      }}
      labels={f.text({
        en: undefined,
        ko: { hidden, refused: "이 정보를 볼 권한이 없어요." },
      })}
    />
  );
}
