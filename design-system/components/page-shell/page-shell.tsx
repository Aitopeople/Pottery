import { Menu, X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { useNavigationHandoff } from "@/components/ui/navigation-handoff";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useLabels } from "@/components/ui/pottery-provider";
import { gutterProps, lengthProps, layoutClass, withBase, type Basis, type Responsive, type Limit, type Space } from "@/lib/layout";
import { cn } from "@/lib/utils";

const defaultLabels = { menu: "Open navigation", navigation: "Navigation", close: "Close navigation" };
const koreanLabels: typeof defaultLabels = { menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

// Complete class strings only, so Tailwind can find them in the source.
const WIDTH = {
  narrow: "max-w-(--container-sm)",
  md: "max-w-(--container-md)",
  lg: "max-w-(--container-lg)",
  default: "max-w-(--container-2xl)",
  wide: "max-w-none",
  full: "max-w-none",
} as const;


/** Bound existing sticky headers to the app surface. Keep body portals outside this layer. */
export function AppSurface({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="app-surface" className={cn("isolate min-w-0", className)} {...props} />;
}

export interface PageShellProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Render a built-in h1. Omit when the caller supplies the page heading in children. */
  title?: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  /** The header's end: the page's own actions. Wraps under the title when the page is narrow. */
  actions?: React.ReactNode;
  /** One row under the header for filters that change the whole page. */
  filters?: React.ReactNode;
  /**
   * Navigation beside the content from lg up. On narrow screens a menu button opens a panel
   * from the inline start edge. Without navigation the page has one column.
   */
  sidebar?: React.ReactNode;
  /** Let the content provide its own distance from the header without changing section spacing. */
  separateHeader?: boolean;
  /** Opt out for in-panel links such as nested navigation. */
  closeOnNavigate?: boolean | ((link: HTMLAnchorElement) => boolean);
  /**
   * Centred widths use container.sm (narrow), container.md (md), container.lg (lg) or container.2xl (default).
   * Wide keeps gutters, full removes content gutters.
   */
  width?: keyof typeof WIDTH;
  respondTo?: Basis;
  /** Optional responsive cap independent of the shell's gutter preset. */
  maxWidth?: Responsive<Limit>;
  gutter?: "auto" | Responsive<Space | (string & {})>;
  /**
   * `page` (default) gives the page its top, bottom and section spacing. `none` leaves all of it to the children:
   * for a workspace that fills the window (`className="h-dvh"`), or sections that set their own rhythm.
   */
  /** Space between direct content children, independent of the header. */
  sectionGap?: Responsive<Space | (string & {})>;
  spacing?: "page" | "none";
  classNames?: Partial<Record<"main" | "header" | "actions" | "filters" | "content" | "sidebar", string>>;
  /** Reserve the document scrollbar track while this page owns scrolling. Leave unset in embeds. */
  scrollbarGutter?: "stable" | "both-edges";
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

const hasContent = (node: React.ReactNode) => node != null && typeof node !== "boolean" && node !== "";

function MenuIcon() {
  return (
    <PotteryIcon name="menu" glyph={Menu} size="lg" className="shrink-0" />
  );
}

function CloseIcon() {
  return (
    <PotteryIcon name="close" glyph={X} className="shrink-0" />
  );
}

/**
 * A main landmark with responsive gutters and optional navigation. The caller decides
 * which header parts to include and the order of sections in the body.
 */
export function PageShell({ title, description, actions, filters, sidebar, separateHeader = true, closeOnNavigate = true, respondTo, maxWidth, gutter = "auto", width = "default", spacing = "page", sectionGap, scrollbarGutter, labels, classNames, className, children, ...props }: PageShellProps) {
  const local = respondTo === "container";
  const sidebarElement = React.useRef<HTMLDivElement>(null);
  const hiddenWide = local ? "@min-[56rem]:hidden" : "lg:hidden";
  const insets = gutterProps(gutter, respondTo);
  const content = width === "full"
    ? gutterProps(gutter === "auto" ? "none" : withBase(gutter, "none"), respondTo)
    : insets;
  const rhythm = lengthProps("gap", sectionGap, respondTo, spacing === "page" ? "section" : undefined);
  const l = useLabels(allLabels, labels);
  const [navOpen, setNavOpen] = React.useState(false);
  const menu = React.useRef<HTMLButtonElement>(null);
  const [direction, setDirection] = React.useState<"ltr" | "rtl">("ltr");
  const hasSidebar = hasContent(sidebar);
  const hasHeading = hasContent(title) || hasContent(description);
  const hasHeader = hasHeading || hasContent(actions);
  const hasFilters = hasContent(filters);
  const own = spacing === "none";
  const closeNavigation = React.useCallback(() => setNavOpen(false), []);
  const finalFocus = useNavigationHandoff(navOpen, sidebarElement, closeNavigation);
  // In the narrow panel, following a link closes it, so a client-side route change does not leave it open.
  const closeOnLink = (event: React.MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (link && (typeof closeOnNavigate === "function" ? closeOnNavigate(link) : closeOnNavigate)) closeNavigation();
  };
  const main = (
    <main data-slot="page-shell-main" className={cn("mx-auto w-full min-w-0", own ? "flex min-h-0 flex-1 flex-col" : (local ? "pt-md @min-[42rem]:pt-(--layout-page-top) pb-(--layout-content-bottom)" : "pt-md md:pt-(--layout-page-top) pb-(--layout-content-bottom)"), WIDTH[width], layoutClass("limit", maxWidth, respondTo), classNames?.main)}>
      {(hasHeader || hasSidebar) && (
        <header data-slot="page-shell-header" style={insets.style as React.CSSProperties} className={cn("flex flex-wrap items-start justify-between gap-md", own && "py-sm", !hasHeader && hiddenWide, insets.className, classNames?.header)}>
          {(hasSidebar || hasHeading) && (
            <div className={cn("flex min-w-0 flex-wrap items-start gap-xs", hasHeading ? (local ? "grow basis-auto @min-[42rem]:basis-[16rem]" : "grow basis-auto md:basis-[16rem]") : hiddenWide)}>
              {hasSidebar && (
                <Sheet open={navOpen} onOpenChange={open => {
                  if (open && menu.current) setDirection(getComputedStyle(menu.current).direction === "rtl" ? "rtl" : "ltr");
                  setNavOpen(open);
                }}>
                  <SheetTrigger ref={menu}
                    onBlur={event => {
                      if (navOpen || event.relatedTarget || event.currentTarget.getClientRects().length) return;
                      const destination = finalFocus();
                      if (destination !== true) destination.focus();
                    }}
                    render={<Button iconOnly variant="ghost" aria-label={l.menu} className={cn("shrink-0", hiddenWide)} />}>
                    <MenuIcon />
                  </SheetTrigger>
                  <SheetContent finalFocus={finalFocus} dir={direction} side={direction === "rtl" ? "right" : "left"} onClick={closeOnLink}>
                    <SheetTitle className="sr-only">{l.navigation}</SheetTitle>
                    {/* The sidebar fills the panel edge to edge: the wrapper takes back the panel's padding, and the
                        sidebar grows from its own width to the panel's. */}
                    <div data-slot="page-shell-nav" className="-m-lg flex flex-1 *:grow">
                      {sidebar}
                    </div>
                    <SheetClose render={<Button iconOnly variant="ghost" size="sm" aria-label={l.close} className="absolute top-xs end-xs" />}>
                      <CloseIcon />
                    </SheetClose>
                  </SheetContent>
                </Sheet>
              )}
              {hasHeading && (
                <div className="flex min-w-0 grow basis-[12rem] flex-col gap-2xs">
                  {hasContent(title) && <h1 className="text-page-title font-semibold break-keep wrap-anywhere text-fg">{title}</h1>}
                  {hasContent(description) && <p className="max-w-[65ch] text-body-sm wrap-anywhere text-fg-subtle">{description}</p>}
                </div>
              )}
            </div>
          )}
          {hasContent(actions) && <div className={cn("flex min-w-0 max-w-full flex-wrap items-center gap-xs", classNames?.actions)}>{actions}</div>}
        </header>
      )}
      {hasFilters && (
        <div data-slot="page-shell-filters" style={insets.style as React.CSSProperties} className={cn((local ? "flex flex-wrap items-center gap-xs @min-[42rem]:gap-sm" : "flex flex-wrap items-center gap-xs md:gap-sm"), own ? "pb-sm" : hasHeader ? (local ? "mt-md @min-[42rem]:mt-lg" : "mt-md md:mt-lg") : hasSidebar && (local ? "mt-md @min-[56rem]:mt-0" : "mt-md lg:mt-0"), insets.className, classNames?.filters)}>
          {filters}
        </div>
      )}
      {/* The shell owns sibling gaps, including an explicit zero. */}
      <div data-slot="page-shell-content" data-space-sections="" style={{ ...content.style, ...rhythm.style } as React.CSSProperties} className={cn(
        "flex flex-col",
        own && "min-h-0 flex-1", rhythm.className,
        separateHeader && !own && (hasFilters || hasHeader ? (local ? "mt-md @min-[42rem]:mt-(--layout-section-gap)" : "mt-md md:mt-(--layout-section-gap)") : hasSidebar && (local ? "mt-md @min-[56rem]:mt-0" : "mt-md lg:mt-0")),
        content.className,
        classNames?.content,
      )}>
        {children}
      </div>
    </main>
  );
  return (
    <div data-slot="page-shell" className={cn(
      "min-h-full w-full isolate",
      own && "flex flex-col",
      hasSidebar && (local ? "@min-[56rem]:grid @min-[56rem]:grid-cols-[auto_minmax(0,1fr)]" : "lg:grid lg:grid-cols-[auto_minmax(0,1fr)]"),
      hasSidebar && own && (local ? "@min-[56rem]:grid-rows-[minmax(0,1fr)]" : "lg:grid-rows-[minmax(0,1fr)]"),
      scrollbarGutter === "stable" && "[html:has(&)]:[scrollbar-gutter:stable]",
      scrollbarGutter === "both-edges" && "[html:has(&)]:[scrollbar-gutter:stable_both-edges]",
      className,
    )} {...props}>
      {hasSidebar && (
        <div data-slot="page-shell-sidebar" ref={sidebarElement} tabIndex={-1}
          onBlurCapture={event => {
            // A breakpoint can hide the focused link without another focus target.
            if (!event.relatedTarget && !event.currentTarget.getClientRects().length && menu.current?.getClientRects().length) {
              menu.current.focus();
            }
          }}
          className={cn("hidden", local ? "@min-[56rem]:block" : "lg:block", classNames?.sidebar)}>
          {sidebar}
        </div>
      )}
      {main}
    </div>
  );
}
