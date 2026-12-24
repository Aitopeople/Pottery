import type { ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading, Text } from "@/components/ui/typography";
import type { LandingContent, LandingLink } from "./landing";

/** A link that looks like the page's action. */
export function LandingAction({ to, ...props }: { to: LandingLink } & Pick<ButtonProps, "variant" | "size" | "className">) {
  return (
    <Button nativeButton={false} role="link" render={<a href={to.href} />} {...props}>
      {to.label}
    </Button>
  );
}

/**
 * The page around a landing's sections: its colors, the header over the first screen, the closing and the footer.
 * The header and the closing are drawn only when the content has them. Under a header the first section runs up behind
 * it and leaves room for it: `pt-3xl` on the section, `mt-2xl` on its content. The overlap is one row high, so a header
 * that wraps to a second row moves the page down instead of covering its headline.
 */
export function LandingFrame({ content, children }: { content: LandingContent; children: ReactNode }) {
  const { brand, nav, theme, closing, footer } = content;
  const hasHeader = Boolean(brand || nav);
  return (
    <div data-color-scheme={theme.scheme} data-page-theme={theme.page} style={theme.colors} className="bg-surface text-fg wrap-break-word">
      {hasHeader && (
        <header className="relative z-10 py-lg">
          <Container className="flex flex-wrap items-center justify-between gap-sm">
            {brand && <a href={brand.href} className="flex min-h-touch min-w-0 items-center text-body-lg font-bold wrap-anywhere">{brand.label}</a>}
            {nav && <LandingAction to={nav} variant="secondary" className={brand ? undefined : "ml-auto"} />}
          </Container>
        </header>
      )}
      <main className={hasHeader ? "-mt-[calc(var(--spacing-touch)+2*var(--spacing-lg))]" : undefined}>
        {children}
        {closing && (
          <section className="bg-surface py-section">
            <Container className="flex flex-col items-start gap-lg">
              <Heading size="display-lg" className="w-full max-w-(--container-md) whitespace-pre-line">{closing.title}</Heading>
              <Text size="lg" tone="subtle" className="max-w-(--container-sm)">{closing.text}</Text>
              <LandingAction to={closing.action} size="lg" />
            </Container>
          </section>
        )}
      </main>
      <footer className="border-t border-line-subtle bg-surface py-lg">
        <Container className="flex flex-wrap items-center justify-between gap-x-xl gap-y-xs">
          <Text size="sm" tone="subtle">{footer.note}</Text>
          <ul className="flex flex-wrap gap-x-lg">
            {footer.links.map((link) => (
              <li key={link.href}><a href={link.href} className="flex min-h-touch items-center text-body-sm text-fg underline underline-offset-4">{link.label}</a></li>
            ))}
          </ul>
        </Container>
      </footer>
    </div>
  );
}
