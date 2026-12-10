import * as React from "react";
import { motion, type Variants } from "motion/react";
import { PotteryMotionConfig } from "@/components/ui/recipes/motion-config";
import { readReducedMotion, spring, useReducedMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TextSegment {
  text: string;
  /** Whitespace between words: rendered as is, never animated. */
  space: boolean;
  /** The pieces that animate, in order: the word itself, or its graphemes when splitting by grapheme. */
  pieces: string[];
}

const WHITESPACE = /^\s+$/u;

/** A segmenter for `locale`, or for the browser's language when `locale` is not a valid language tag. */
function segmenter(Segmenter: typeof Intl.Segmenter, locale: string | undefined, granularity: "word" | "grapheme"): Intl.Segmenter {
  try {
    return new Segmenter(locale, { granularity });
  } catch {
    return new Segmenter(undefined, { granularity });
  }
}

/**
 * Cuts text into words (Korean 어절: what sits between spaces, particles and punctuation included) or, with
 * `by: "grapheme"`, into the graphemes of each word: a Hangul syllable, an emoji with its joiners, a letter
 * with its accents. `Intl.Segmenter` does the cutting, so nothing is split inside a grapheme; without it, words
 * are cut at whitespace and graphemes are not split at all. A `locale` that is not a valid language tag falls
 * back to the browser's language instead of throwing.
 */
export function segmentText(text: string, options: { by?: "word" | "grapheme"; locale?: string } = {}): TextSegment[] {
  const { by = "word", locale } = options;
  const Segmenter = typeof Intl !== "undefined" ? Intl.Segmenter : undefined;
  // Word boundaries from the segmenter, then joined back up to the whitespace: "시스템을," is one 어절.
  const parts = Segmenter ? Array.from(segmenter(Segmenter, locale, "word").segment(text), (s) => s.segment) : text.split(/(\s+)/u);
  const words: { text: string; space: boolean }[] = [];
  for (const part of parts) {
    if (!part) continue;
    const space = WHITESPACE.test(part);
    const last = words[words.length - 1];
    if (last && last.space === space) last.text += part;
    else words.push({ text: part, space });
  }
  const graphemes = by === "grapheme" && Segmenter ? segmenter(Segmenter, locale, "grapheme") : undefined;
  return words.map((w) => ({
    ...w,
    pieces: w.space ? [] : graphemes ? Array.from(graphemes.segment(w.text), (s) => s.segment) : [w.text],
  }));
}

type Phase = "static" | "hidden" | "shown";

type SplitTextElement = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";

export interface SplitTextProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** The text, as it should be read. */
  text: string;
  /** The element: `p` (default), a heading, `span` or `div`. */
  as?: SplitTextElement;
  /** Animate word by word (Korean 어절, default) or grapheme by grapheme (a Hangul syllable, a letter). */
  by?: "word" | "grapheme";
  /** The text's language for the segmenter (`"ko"`, `"en"`). Default: the browser's. */
  locale?: string;
  /** Seconds between one piece and the next. Default 0.04 for words, 0.02 for graphemes. */
  stagger?: number;
}

/**
 * Text that rises into place piece by piece the first time it scrolls into view. The original text is one
 * sr-only copy, the pieces are `aria-hidden`, so a screen reader reads the sentence as written. Text that is
 * already in view when the page becomes interactive does not animate: content is never hidden after it has
 * been seen. Under reduced motion the whole text is simply there.
 */
export function SplitText({ text, as: Tag = "p", by = "word", locale, stagger, className, ...props }: SplitTextProps) {
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotionPreference(ref);
  const [phase, setPhase] = React.useState<Phase>("static");
  const segments = React.useMemo(() => segmentText(text, { by, locale }), [text, by, locale]);
  const step = stagger ?? (by === "grapheme" ? 0.02 : 0.04);

  React.useEffect(() => {
    const el = ref.current;
    // Read again here: in a client-only first render the hook cannot see a data-motion ancestor yet.
    if (reduced || !el || readReducedMotion(el) || typeof IntersectionObserver !== "function") {
      setPhase("static");
      return;
    }
    // The first answer decides: in view now → it stays as it is; below or above → hidden, shown when it enters.
    let first = true;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1]?.isIntersecting ?? false;
      if (first) {
        first = false;
        if (visible) observer.disconnect();
        else setPhase("hidden");
        return;
      }
      if (visible) {
        setPhase("shown");
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, text]);

  const variants: Variants = {
    static: { opacity: 1, y: 0 },
    hidden: { opacity: 0, y: "0.4em", transition: { duration: 0 } },
    shown: (i: number) => ({ opacity: 1, y: 0, transition: { ...spring.gentle, delay: i * step } }),
  };

  let index = 0;
  const piece = (p: string, key: React.Key) => (
    <motion.span key={key} data-slot="split-text-piece" className="inline-block" custom={index++} variants={variants} initial={false} animate={reduced ? "static" : phase}>
      {p}
    </motion.span>
  );

  return (
    <PotteryMotionConfig scope={ref}>
      <Tag ref={ref as React.Ref<never>} data-slot="split-text" data-phase={reduced ? "static" : phase} className={cn("break-keep", className)} {...props}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {segments.map((s, i) =>
            s.space ? (
              s.text
            ) : by === "grapheme" ? (
              // Graphemes of one word stay on one line together.
              <span key={i} className="inline-block whitespace-nowrap">
                {s.pieces.map((p, j) => piece(p, j))}
              </span>
            ) : (
              piece(s.pieces[0], i)
            ),
          )}
        </span>
      </Tag>
    </PotteryMotionConfig>
  );
}
