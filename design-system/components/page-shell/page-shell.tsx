import * as React from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const defaultLabels = { menu: "Open navigation", navigation: "Navigation", close: "Close navigation" };

// Complete class strings only, so Tailwind can find them in the source.
const WIDTH = {
  narrow: "max-w-(--container-sm)",
  default: "max-w-(--container-2xl)",
  wide: "max-w-none",
  full: "max-w-none",
} as const;

const GUTTER = "px-(--layout-gutter-narrow) lg:px-(--layout-gutter)";

export interface PageShellProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The page's one heading, rendered as its h1. */
  title: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  /** The header's end: the page's own actions. Wraps under the title when the page is narrow. */
  actions?: React.ReactNode;
  /** One row under the header for filters that change the whole page. */
  filters?: React.ReactNode;
  /**
   * Navigation beside the content, from `lg` up. Below `lg` it moves into a panel from the left, opened by a
   * menu button before the title. Without it the page is one column.
   */
  sidebar?: React.ReactNode;
  /**
   * The content's max width: `default` (container.2xl), `wide` (no max, with gutters), `full` (edge to edge) or
   * `narrow` (container.sm: the header and the content in one centred column, for a page that is one short
   * form; pass no `sidebar` and no `filters` with it).
   */
  width?: keyof typeof WIDTH;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="shrink-0">
      <path d="M3 4.5h12M3 9h12M3 13.5h12" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="shrink-0">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

/**
 * The frame every page template starts from: header, filters row, content width, gutters and the space
 * between sections. A page passes content; it never adds layout classes here.
 */
export function PageShell({ title, description, actions, filters, sidebar, width = "default", labels, className, children, ...props }: PageShellProps) {
  const l = { ...defaultLabels, ...labels };
  const [navOpen, setNavOpen] = React.useState(false);
  const hasSidebar = sidebar != null;
  // From lg up the sidebar is in its column, so a panel left open on a narrow window closes when it widens.
  React.useEffect(() => {
    if (!navOpen || typeof window.matchMedia !== "function") return;
    const lg = getComputedStyle(document.documentElement).getPropertyValue("--breakpoint-lg").trim() || "64rem";
    const wide = window.matchMedia(`(min-width: ${lg})`);
    const close = () => wide.matches && setNavOpen(false);
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [navOpen]);
  // In the narrow panel, following a link closes it, so a client-side route change does not leave it open.
  const closeOnLink = (event: React.MouseEvent) => {
    if ((event.target as Element).closest("a[href]")) setNavOpen(false);
  };
  const main = (
    <main data-slot="page-shell-main" className={cn("mx-auto w-full min-w-0 pt-(--layout-page-top) pb-(--layout-content-bottom)", WIDTH[width])}>
      <header data-slot="page-shell-header" className={cn("flex flex-wrap items-start justify-between gap-md", GUTTER)}>
        <div className="flex min-w-0 grow basis-[16rem] items-start gap-xs">
          {hasSidebar && (
            <Sheet open={navOpen} onOpenChange={setNavOpen}>
              <SheetTrigger render={<Button iconOnly variant="ghost" aria-label={l.menu} className="shrink-0 lg:hidden" />}>
                <MenuIcon />
              </SheetTrigger>
              <SheetContent side="left" onClick={closeOnLink}>
                <SheetTitle className="sr-only">{l.navigation}</SheetTitle>
                {/* The sidebar fills the panel edge to edge: the wrapper takes back the panel's padding, and the
                    sidebar grows from its own width to the panel's. */}
                <div data-slot="page-shell-nav" className="-m-lg flex flex-1 *:grow">
                  {sidebar}
                </div>
                <SheetClose render={<Button iconOnly variant="ghost" size="sm" aria-label={l.close} className="absolute top-xs right-xs" />}>
                  <CloseIcon />
                </SheetClose>
              </SheetContent>
            </Sheet>
          )}
          <div className="flex min-w-0 flex-col gap-2xs">
            <h1 className="text-heading-md font-semibold wrap-break-word text-fg">{title}</h1>
            {description != null && <p className="text-body-sm wrap-break-word text-fg-subtle">{description}</p>}
          </div>
        </div>
        {actions != null && <div className="flex max-w-full flex-wrap items-center gap-xs">{actions}</div>}
      </header>
      {filters != null && (
        <div data-slot="page-shell-filters" className={cn("mt-lg flex flex-wrap items-center gap-sm", GUTTER)}>
          {filters}
        </div>
      )}
      {/* PageShell owns the space between sections, so a Section child drops its own page-level padding. */}
      <div data-slot="page-shell-content" className={cn("mt-(--layout-section-gap) flex flex-col gap-(--layout-section-gap) *:data-[slot=section]:py-0!", width !== "full" && GUTTER)}>
        {children}
      </div>
    </main>
  );
  return (
    <div data-slot="page-shell" className={cn("min-h-full w-full", hasSidebar && "lg:grid lg:grid-cols-[auto_minmax(0,1fr)]", className)} {...props}>
      {hasSidebar && (
        <div data-slot="page-shell-sidebar" className="hidden lg:block">
          {sidebar}
        </div>
      )}
      {main}
    </div>
  );
}
