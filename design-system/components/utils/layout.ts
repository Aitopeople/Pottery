// Each utility is a literal so consumer Tailwind builds can discover every breakpoint.
// Container values respond to the nearest query container, including a Grid wrapper.
export type Responsive<T> = T | { base?: T; md?: T; lg?: T };
export type Basis = "viewport" | "container";

const classes = {
  "gap": {
    "none": "gap-0 md:gap-0 lg:gap-0 @min-[42rem]:gap-0 @min-[56rem]:gap-0",
    "3xs": "gap-3xs md:gap-3xs lg:gap-3xs @min-[42rem]:gap-3xs @min-[56rem]:gap-3xs",
    "2xs": "gap-2xs md:gap-2xs lg:gap-2xs @min-[42rem]:gap-2xs @min-[56rem]:gap-2xs",
    "xs": "gap-xs md:gap-xs lg:gap-xs @min-[42rem]:gap-xs @min-[56rem]:gap-xs",
    "sm": "gap-sm md:gap-sm lg:gap-sm @min-[42rem]:gap-sm @min-[56rem]:gap-sm",
    "md": "gap-md md:gap-md lg:gap-md @min-[42rem]:gap-md @min-[56rem]:gap-md",
    "lg": "gap-lg md:gap-lg lg:gap-lg @min-[42rem]:gap-lg @min-[56rem]:gap-lg",
    "xl": "gap-xl md:gap-xl lg:gap-xl @min-[42rem]:gap-xl @min-[56rem]:gap-xl",
    "2xl": "gap-2xl md:gap-2xl lg:gap-2xl @min-[42rem]:gap-2xl @min-[56rem]:gap-2xl",
    "3xl": "gap-3xl md:gap-3xl lg:gap-3xl @min-[42rem]:gap-3xl @min-[56rem]:gap-3xl",
    "inline": "gap-(--layout-inline) md:gap-(--layout-inline) lg:gap-(--layout-inline) @min-[42rem]:gap-(--layout-inline) @min-[56rem]:gap-(--layout-inline)",
    "related": "gap-(--layout-related) md:gap-(--layout-related) lg:gap-(--layout-related) @min-[42rem]:gap-(--layout-related) @min-[56rem]:gap-(--layout-related)",
    "group": "gap-(--layout-group) md:gap-(--layout-group) lg:gap-(--layout-group) @min-[42rem]:gap-(--layout-group) @min-[56rem]:gap-(--layout-group)",
    "block": "gap-(--layout-block) md:gap-(--layout-block) lg:gap-(--layout-block) @min-[42rem]:gap-(--layout-block) @min-[56rem]:gap-(--layout-block)",
    "inset": "gap-(--layout-inset) md:gap-(--layout-inset) lg:gap-(--layout-inset) @min-[42rem]:gap-(--layout-inset) @min-[56rem]:gap-(--layout-inset)",
    "column-gap": "gap-(--layout-column-gap) md:gap-(--layout-column-gap) lg:gap-(--layout-column-gap) @min-[42rem]:gap-(--layout-column-gap) @min-[56rem]:gap-(--layout-column-gap)",
    "section": "gap-(--layout-section-gap) md:gap-(--layout-section-gap) lg:gap-(--layout-section-gap) @min-[42rem]:gap-(--layout-section-gap) @min-[56rem]:gap-(--layout-section-gap)",
    "fluid-section": "gap-section md:gap-section lg:gap-section @min-[42rem]:gap-section @min-[56rem]:gap-section",
  },
  "gap-x": {
    "none": "gap-x-0 md:gap-x-0 lg:gap-x-0 @min-[42rem]:gap-x-0 @min-[56rem]:gap-x-0",
    "3xs": "gap-x-3xs md:gap-x-3xs lg:gap-x-3xs @min-[42rem]:gap-x-3xs @min-[56rem]:gap-x-3xs",
    "2xs": "gap-x-2xs md:gap-x-2xs lg:gap-x-2xs @min-[42rem]:gap-x-2xs @min-[56rem]:gap-x-2xs",
    "xs": "gap-x-xs md:gap-x-xs lg:gap-x-xs @min-[42rem]:gap-x-xs @min-[56rem]:gap-x-xs",
    "sm": "gap-x-sm md:gap-x-sm lg:gap-x-sm @min-[42rem]:gap-x-sm @min-[56rem]:gap-x-sm",
    "md": "gap-x-md md:gap-x-md lg:gap-x-md @min-[42rem]:gap-x-md @min-[56rem]:gap-x-md",
    "lg": "gap-x-lg md:gap-x-lg lg:gap-x-lg @min-[42rem]:gap-x-lg @min-[56rem]:gap-x-lg",
    "xl": "gap-x-xl md:gap-x-xl lg:gap-x-xl @min-[42rem]:gap-x-xl @min-[56rem]:gap-x-xl",
    "2xl": "gap-x-2xl md:gap-x-2xl lg:gap-x-2xl @min-[42rem]:gap-x-2xl @min-[56rem]:gap-x-2xl",
    "3xl": "gap-x-3xl md:gap-x-3xl lg:gap-x-3xl @min-[42rem]:gap-x-3xl @min-[56rem]:gap-x-3xl",
    "inline": "gap-x-(--layout-inline) md:gap-x-(--layout-inline) lg:gap-x-(--layout-inline) @min-[42rem]:gap-x-(--layout-inline) @min-[56rem]:gap-x-(--layout-inline)",
    "related": "gap-x-(--layout-related) md:gap-x-(--layout-related) lg:gap-x-(--layout-related) @min-[42rem]:gap-x-(--layout-related) @min-[56rem]:gap-x-(--layout-related)",
    "group": "gap-x-(--layout-group) md:gap-x-(--layout-group) lg:gap-x-(--layout-group) @min-[42rem]:gap-x-(--layout-group) @min-[56rem]:gap-x-(--layout-group)",
    "block": "gap-x-(--layout-block) md:gap-x-(--layout-block) lg:gap-x-(--layout-block) @min-[42rem]:gap-x-(--layout-block) @min-[56rem]:gap-x-(--layout-block)",
    "inset": "gap-x-(--layout-inset) md:gap-x-(--layout-inset) lg:gap-x-(--layout-inset) @min-[42rem]:gap-x-(--layout-inset) @min-[56rem]:gap-x-(--layout-inset)",
    "column-gap": "gap-x-(--layout-column-gap) md:gap-x-(--layout-column-gap) lg:gap-x-(--layout-column-gap) @min-[42rem]:gap-x-(--layout-column-gap) @min-[56rem]:gap-x-(--layout-column-gap)",
    "section": "gap-x-(--layout-section-gap) md:gap-x-(--layout-section-gap) lg:gap-x-(--layout-section-gap) @min-[42rem]:gap-x-(--layout-section-gap) @min-[56rem]:gap-x-(--layout-section-gap)",
    "fluid-section": "gap-x-section md:gap-x-section lg:gap-x-section @min-[42rem]:gap-x-section @min-[56rem]:gap-x-section",
  },
  "gap-y": {
    "none": "gap-y-0 md:gap-y-0 lg:gap-y-0 @min-[42rem]:gap-y-0 @min-[56rem]:gap-y-0",
    "3xs": "gap-y-3xs md:gap-y-3xs lg:gap-y-3xs @min-[42rem]:gap-y-3xs @min-[56rem]:gap-y-3xs",
    "2xs": "gap-y-2xs md:gap-y-2xs lg:gap-y-2xs @min-[42rem]:gap-y-2xs @min-[56rem]:gap-y-2xs",
    "xs": "gap-y-xs md:gap-y-xs lg:gap-y-xs @min-[42rem]:gap-y-xs @min-[56rem]:gap-y-xs",
    "sm": "gap-y-sm md:gap-y-sm lg:gap-y-sm @min-[42rem]:gap-y-sm @min-[56rem]:gap-y-sm",
    "md": "gap-y-md md:gap-y-md lg:gap-y-md @min-[42rem]:gap-y-md @min-[56rem]:gap-y-md",
    "lg": "gap-y-lg md:gap-y-lg lg:gap-y-lg @min-[42rem]:gap-y-lg @min-[56rem]:gap-y-lg",
    "xl": "gap-y-xl md:gap-y-xl lg:gap-y-xl @min-[42rem]:gap-y-xl @min-[56rem]:gap-y-xl",
    "2xl": "gap-y-2xl md:gap-y-2xl lg:gap-y-2xl @min-[42rem]:gap-y-2xl @min-[56rem]:gap-y-2xl",
    "3xl": "gap-y-3xl md:gap-y-3xl lg:gap-y-3xl @min-[42rem]:gap-y-3xl @min-[56rem]:gap-y-3xl",
    "inline": "gap-y-(--layout-inline) md:gap-y-(--layout-inline) lg:gap-y-(--layout-inline) @min-[42rem]:gap-y-(--layout-inline) @min-[56rem]:gap-y-(--layout-inline)",
    "related": "gap-y-(--layout-related) md:gap-y-(--layout-related) lg:gap-y-(--layout-related) @min-[42rem]:gap-y-(--layout-related) @min-[56rem]:gap-y-(--layout-related)",
    "group": "gap-y-(--layout-group) md:gap-y-(--layout-group) lg:gap-y-(--layout-group) @min-[42rem]:gap-y-(--layout-group) @min-[56rem]:gap-y-(--layout-group)",
    "block": "gap-y-(--layout-block) md:gap-y-(--layout-block) lg:gap-y-(--layout-block) @min-[42rem]:gap-y-(--layout-block) @min-[56rem]:gap-y-(--layout-block)",
    "inset": "gap-y-(--layout-inset) md:gap-y-(--layout-inset) lg:gap-y-(--layout-inset) @min-[42rem]:gap-y-(--layout-inset) @min-[56rem]:gap-y-(--layout-inset)",
    "column-gap": "gap-y-(--layout-column-gap) md:gap-y-(--layout-column-gap) lg:gap-y-(--layout-column-gap) @min-[42rem]:gap-y-(--layout-column-gap) @min-[56rem]:gap-y-(--layout-column-gap)",
    "section": "gap-y-(--layout-section-gap) md:gap-y-(--layout-section-gap) lg:gap-y-(--layout-section-gap) @min-[42rem]:gap-y-(--layout-section-gap) @min-[56rem]:gap-y-(--layout-section-gap)",
    "fluid-section": "gap-y-section md:gap-y-section lg:gap-y-section @min-[42rem]:gap-y-section @min-[56rem]:gap-y-section",
  },
  "p": {
    "none": "p-0 md:p-0 lg:p-0 @min-[42rem]:p-0 @min-[56rem]:p-0",
    "3xs": "p-3xs md:p-3xs lg:p-3xs @min-[42rem]:p-3xs @min-[56rem]:p-3xs",
    "2xs": "p-2xs md:p-2xs lg:p-2xs @min-[42rem]:p-2xs @min-[56rem]:p-2xs",
    "xs": "p-xs md:p-xs lg:p-xs @min-[42rem]:p-xs @min-[56rem]:p-xs",
    "sm": "p-sm md:p-sm lg:p-sm @min-[42rem]:p-sm @min-[56rem]:p-sm",
    "md": "p-md md:p-md lg:p-md @min-[42rem]:p-md @min-[56rem]:p-md",
    "lg": "p-lg md:p-lg lg:p-lg @min-[42rem]:p-lg @min-[56rem]:p-lg",
    "xl": "p-xl md:p-xl lg:p-xl @min-[42rem]:p-xl @min-[56rem]:p-xl",
    "2xl": "p-2xl md:p-2xl lg:p-2xl @min-[42rem]:p-2xl @min-[56rem]:p-2xl",
    "3xl": "p-3xl md:p-3xl lg:p-3xl @min-[42rem]:p-3xl @min-[56rem]:p-3xl",
    "inline": "p-(--layout-inline) md:p-(--layout-inline) lg:p-(--layout-inline) @min-[42rem]:p-(--layout-inline) @min-[56rem]:p-(--layout-inline)",
    "related": "p-(--layout-related) md:p-(--layout-related) lg:p-(--layout-related) @min-[42rem]:p-(--layout-related) @min-[56rem]:p-(--layout-related)",
    "group": "p-(--layout-group) md:p-(--layout-group) lg:p-(--layout-group) @min-[42rem]:p-(--layout-group) @min-[56rem]:p-(--layout-group)",
    "block": "p-(--layout-block) md:p-(--layout-block) lg:p-(--layout-block) @min-[42rem]:p-(--layout-block) @min-[56rem]:p-(--layout-block)",
    "inset": "p-(--layout-inset) md:p-(--layout-inset) lg:p-(--layout-inset) @min-[42rem]:p-(--layout-inset) @min-[56rem]:p-(--layout-inset)",
    "column-gap": "p-(--layout-column-gap) md:p-(--layout-column-gap) lg:p-(--layout-column-gap) @min-[42rem]:p-(--layout-column-gap) @min-[56rem]:p-(--layout-column-gap)",
    "section": "p-(--layout-section-gap) md:p-(--layout-section-gap) lg:p-(--layout-section-gap) @min-[42rem]:p-(--layout-section-gap) @min-[56rem]:p-(--layout-section-gap)",
    "fluid-section": "p-section md:p-section lg:p-section @min-[42rem]:p-section @min-[56rem]:p-section",
  },
  "px": {
    "none": "px-0 md:px-0 lg:px-0 @min-[42rem]:px-0 @min-[56rem]:px-0",
    "3xs": "px-3xs md:px-3xs lg:px-3xs @min-[42rem]:px-3xs @min-[56rem]:px-3xs",
    "2xs": "px-2xs md:px-2xs lg:px-2xs @min-[42rem]:px-2xs @min-[56rem]:px-2xs",
    "xs": "px-xs md:px-xs lg:px-xs @min-[42rem]:px-xs @min-[56rem]:px-xs",
    "sm": "px-sm md:px-sm lg:px-sm @min-[42rem]:px-sm @min-[56rem]:px-sm",
    "md": "px-md md:px-md lg:px-md @min-[42rem]:px-md @min-[56rem]:px-md",
    "lg": "px-lg md:px-lg lg:px-lg @min-[42rem]:px-lg @min-[56rem]:px-lg",
    "xl": "px-xl md:px-xl lg:px-xl @min-[42rem]:px-xl @min-[56rem]:px-xl",
    "2xl": "px-2xl md:px-2xl lg:px-2xl @min-[42rem]:px-2xl @min-[56rem]:px-2xl",
    "3xl": "px-3xl md:px-3xl lg:px-3xl @min-[42rem]:px-3xl @min-[56rem]:px-3xl",
    "inline": "px-(--layout-inline) md:px-(--layout-inline) lg:px-(--layout-inline) @min-[42rem]:px-(--layout-inline) @min-[56rem]:px-(--layout-inline)",
    "related": "px-(--layout-related) md:px-(--layout-related) lg:px-(--layout-related) @min-[42rem]:px-(--layout-related) @min-[56rem]:px-(--layout-related)",
    "group": "px-(--layout-group) md:px-(--layout-group) lg:px-(--layout-group) @min-[42rem]:px-(--layout-group) @min-[56rem]:px-(--layout-group)",
    "block": "px-(--layout-block) md:px-(--layout-block) lg:px-(--layout-block) @min-[42rem]:px-(--layout-block) @min-[56rem]:px-(--layout-block)",
    "inset": "px-(--layout-inset) md:px-(--layout-inset) lg:px-(--layout-inset) @min-[42rem]:px-(--layout-inset) @min-[56rem]:px-(--layout-inset)",
    "column-gap": "px-(--layout-column-gap) md:px-(--layout-column-gap) lg:px-(--layout-column-gap) @min-[42rem]:px-(--layout-column-gap) @min-[56rem]:px-(--layout-column-gap)",
    "section": "px-(--layout-section-gap) md:px-(--layout-section-gap) lg:px-(--layout-section-gap) @min-[42rem]:px-(--layout-section-gap) @min-[56rem]:px-(--layout-section-gap)",
    "fluid-section": "px-section md:px-section lg:px-section @min-[42rem]:px-section @min-[56rem]:px-section",
  },
  "py": {
    "none": "py-0 md:py-0 lg:py-0 @min-[42rem]:py-0 @min-[56rem]:py-0",
    "3xs": "py-3xs md:py-3xs lg:py-3xs @min-[42rem]:py-3xs @min-[56rem]:py-3xs",
    "2xs": "py-2xs md:py-2xs lg:py-2xs @min-[42rem]:py-2xs @min-[56rem]:py-2xs",
    "xs": "py-xs md:py-xs lg:py-xs @min-[42rem]:py-xs @min-[56rem]:py-xs",
    "sm": "py-sm md:py-sm lg:py-sm @min-[42rem]:py-sm @min-[56rem]:py-sm",
    "md": "py-md md:py-md lg:py-md @min-[42rem]:py-md @min-[56rem]:py-md",
    "lg": "py-lg md:py-lg lg:py-lg @min-[42rem]:py-lg @min-[56rem]:py-lg",
    "xl": "py-xl md:py-xl lg:py-xl @min-[42rem]:py-xl @min-[56rem]:py-xl",
    "2xl": "py-2xl md:py-2xl lg:py-2xl @min-[42rem]:py-2xl @min-[56rem]:py-2xl",
    "3xl": "py-3xl md:py-3xl lg:py-3xl @min-[42rem]:py-3xl @min-[56rem]:py-3xl",
    "inline": "py-(--layout-inline) md:py-(--layout-inline) lg:py-(--layout-inline) @min-[42rem]:py-(--layout-inline) @min-[56rem]:py-(--layout-inline)",
    "related": "py-(--layout-related) md:py-(--layout-related) lg:py-(--layout-related) @min-[42rem]:py-(--layout-related) @min-[56rem]:py-(--layout-related)",
    "group": "py-(--layout-group) md:py-(--layout-group) lg:py-(--layout-group) @min-[42rem]:py-(--layout-group) @min-[56rem]:py-(--layout-group)",
    "block": "py-(--layout-block) md:py-(--layout-block) lg:py-(--layout-block) @min-[42rem]:py-(--layout-block) @min-[56rem]:py-(--layout-block)",
    "inset": "py-(--layout-inset) md:py-(--layout-inset) lg:py-(--layout-inset) @min-[42rem]:py-(--layout-inset) @min-[56rem]:py-(--layout-inset)",
    "column-gap": "py-(--layout-column-gap) md:py-(--layout-column-gap) lg:py-(--layout-column-gap) @min-[42rem]:py-(--layout-column-gap) @min-[56rem]:py-(--layout-column-gap)",
    "section": "py-(--layout-section-gap) md:py-(--layout-section-gap) lg:py-(--layout-section-gap) @min-[42rem]:py-(--layout-section-gap) @min-[56rem]:py-(--layout-section-gap)",
    "fluid-section": "py-section md:py-section lg:py-section @min-[42rem]:py-section @min-[56rem]:py-section",
  },
  "align": {
    "start": "items-start md:items-start lg:items-start @min-[42rem]:items-start @min-[56rem]:items-start",
    "center": "items-center md:items-center lg:items-center @min-[42rem]:items-center @min-[56rem]:items-center",
    "end": "items-end md:items-end lg:items-end @min-[42rem]:items-end @min-[56rem]:items-end",
    "baseline": "items-baseline md:items-baseline lg:items-baseline @min-[42rem]:items-baseline @min-[56rem]:items-baseline",
    "stretch": "items-stretch md:items-stretch lg:items-stretch @min-[42rem]:items-stretch @min-[56rem]:items-stretch",
  },
  "justify": {
    "start": "justify-start md:justify-start lg:justify-start @min-[42rem]:justify-start @min-[56rem]:justify-start",
    "center": "justify-center md:justify-center lg:justify-center @min-[42rem]:justify-center @min-[56rem]:justify-center",
    "end": "justify-end md:justify-end lg:justify-end @min-[42rem]:justify-end @min-[56rem]:justify-end",
    "between": "justify-between md:justify-between lg:justify-between @min-[42rem]:justify-between @min-[56rem]:justify-between",
    "around": "justify-around md:justify-around lg:justify-around @min-[42rem]:justify-around @min-[56rem]:justify-around",
    "evenly": "justify-evenly md:justify-evenly lg:justify-evenly @min-[42rem]:justify-evenly @min-[56rem]:justify-evenly",
  },
  "text": {
    "start": "text-start md:text-start lg:text-start @min-[42rem]:text-start @min-[56rem]:text-start",
    "center": "text-center md:text-center lg:text-center @min-[42rem]:text-center @min-[56rem]:text-center",
    "end": "text-end md:text-end lg:text-end @min-[42rem]:text-end @min-[56rem]:text-end",
    "justify": "text-justify md:text-justify lg:text-justify @min-[42rem]:text-justify @min-[56rem]:text-justify",
  },
  "place": {
    "start": "justify-items-start md:justify-items-start lg:justify-items-start @min-[42rem]:justify-items-start @min-[56rem]:justify-items-start",
    "center": "justify-items-center md:justify-items-center lg:justify-items-center @min-[42rem]:justify-items-center @min-[56rem]:justify-items-center",
    "end": "justify-items-end md:justify-items-end lg:justify-items-end @min-[42rem]:justify-items-end @min-[56rem]:justify-items-end",
    "stretch": "justify-items-stretch md:justify-items-stretch lg:justify-items-stretch @min-[42rem]:justify-items-stretch @min-[56rem]:justify-items-stretch",
  },
  "direction": {
    "column": "flex-col md:flex-col lg:flex-col @min-[42rem]:flex-col @min-[56rem]:flex-col",
    "row": "flex-row md:flex-row lg:flex-row @min-[42rem]:flex-row @min-[56rem]:flex-row",
    "row-reverse": "flex-row-reverse md:flex-row-reverse lg:flex-row-reverse @min-[42rem]:flex-row-reverse @min-[56rem]:flex-row-reverse",
    "column-reverse": "flex-col-reverse md:flex-col-reverse lg:flex-col-reverse @min-[42rem]:flex-col-reverse @min-[56rem]:flex-col-reverse",
  },
  "position": {
    "start": "[margin-inline:0_auto] md:[margin-inline:0_auto] lg:[margin-inline:0_auto] @min-[42rem]:[margin-inline:0_auto] @min-[56rem]:[margin-inline:0_auto]",
    "center": "mx-auto md:mx-auto lg:mx-auto @min-[42rem]:mx-auto @min-[56rem]:mx-auto",
    "end": "[margin-inline:auto_0] md:[margin-inline:auto_0] lg:[margin-inline:auto_0] @min-[42rem]:[margin-inline:auto_0] @min-[56rem]:[margin-inline:auto_0]",
  },
  "width": {
    "fit": "w-fit md:w-fit lg:w-fit @min-[42rem]:w-fit @min-[56rem]:w-fit",
    "full": "w-full md:w-full lg:w-full @min-[42rem]:w-full @min-[56rem]:w-full",
    "auto": "w-auto md:w-auto lg:w-auto @min-[42rem]:w-auto @min-[56rem]:w-auto",
    "min": "w-min md:w-min lg:w-min @min-[42rem]:w-min @min-[56rem]:w-min",
    "max": "w-max md:w-max lg:w-max @min-[42rem]:w-max @min-[56rem]:w-max",
  },
  "limit": {
    "sm": "max-w-(--container-sm) md:max-w-(--container-sm) lg:max-w-(--container-sm) @min-[42rem]:max-w-(--container-sm) @min-[56rem]:max-w-(--container-sm)",
    "md": "max-w-(--container-md) md:max-w-(--container-md) lg:max-w-(--container-md) @min-[42rem]:max-w-(--container-md) @min-[56rem]:max-w-(--container-md)",
    "lg": "max-w-(--container-lg) md:max-w-(--container-lg) lg:max-w-(--container-lg) @min-[42rem]:max-w-(--container-lg) @min-[56rem]:max-w-(--container-lg)",
    "xl": "max-w-(--container-xl) md:max-w-(--container-xl) lg:max-w-(--container-xl) @min-[42rem]:max-w-(--container-xl) @min-[56rem]:max-w-(--container-xl)",
    "2xl": "max-w-(--container-2xl) md:max-w-(--container-2xl) lg:max-w-(--container-2xl) @min-[42rem]:max-w-(--container-2xl) @min-[56rem]:max-w-(--container-2xl)",
    "compact": "max-w-(--container-sm) md:max-w-(--container-sm) lg:max-w-(--container-sm) @min-[42rem]:max-w-(--container-sm) @min-[56rem]:max-w-(--container-sm)",
    "content": "max-w-(--container-md) md:max-w-(--container-md) lg:max-w-(--container-md) @min-[42rem]:max-w-(--container-md) @min-[56rem]:max-w-(--container-md)",
    "wide": "max-w-(--container-2xl) md:max-w-(--container-2xl) lg:max-w-(--container-2xl) @min-[42rem]:max-w-(--container-2xl) @min-[56rem]:max-w-(--container-2xl)",
    "measure": "max-w-(--layout-measure) md:max-w-(--layout-measure) lg:max-w-(--layout-measure) @min-[42rem]:max-w-(--layout-measure) @min-[56rem]:max-w-(--layout-measure)",
    "none": "max-w-none md:max-w-none lg:max-w-none @min-[42rem]:max-w-none @min-[56rem]:max-w-none",
  },
} as const;

type Scale = typeof classes;
export type Space = keyof Scale["gap"];
export type Align = keyof Scale["align"];
export type Justify = keyof Scale["justify"];
export type TextAlign = keyof Scale["text"];
export type Direction = keyof Scale["direction"];
export type Width = keyof Scale["width"];
export type Limit = keyof Scale["limit"];

export function layoutClass<K extends keyof Scale>(
  key: K, value?: Responsive<keyof Scale[K] & string>, basis: Basis = "viewport",
): string {
  const table: Record<string, string> = classes[key];
  const at = (v: string | undefined, index: number) =>
    v && Object.hasOwn(table, v) ? table[v].split(" ")[index] : undefined;
  if (!value) return "";
  if (typeof value === "string") return at(value, 0) ?? "";
  const offset = basis === "container" ? 2 : 0;
  return [at(value.base, 0), at(value.md, offset + 1), at(value.lg, offset + 2)].filter(Boolean).join(" ");
}

/** Sparse overrides keep component defaults below their first breakpoint. */
export function withBase<T extends string>(value: Responsive<T>, base: T): Responsive<T> {
  return typeof value === "string" ? value : { ...value, base: value.base ?? base };
}

// Once an axis is specified, later shorthand changes only affect the other axis.
// Resolve before generating utilities so stylesheet order cannot change the result.
function axis<T extends string>(common?: Responsive<T>, specific?: Responsive<T>): Responsive<T> | undefined {
  if (!specific) return common;
  if (!common || typeof specific === "string") return specific;
  const shared = typeof common === "string" ? { base: common } : common;
  return {
    base: specific.base ?? shared.base,
    md: specific.md ?? (specific.base ? undefined : shared.md),
    lg: specific.lg ?? (specific.base || specific.md ? undefined : shared.lg),
  };
}

export function spacingClasses(kind: "gap" | "p", common?: Responsive<Space>, x?: Responsive<Space>, y?: Responsive<Space>, basis?: Basis) {
  if (!x && !y) return layoutClass(kind, common, basis);
  return [
    layoutClass(kind === "gap" ? "gap-x" : "px", axis(common, x), basis),
    layoutClass(kind === "gap" ? "gap-y" : "py", axis(common, y), basis),
  ];
}

/** A single padding utility lets px-0 override the whole automatic gutter. */
export function gutterProps(value: Gap = "auto", basis: Basis = "viewport") {
  const slots = typeof value === "string" ? { base: value } : value;
  const resolve = (v?: string) => v === "auto" ? "var(--ptry-gutter)" : v;
  const auto = !slots.base || slots.base === "auto";
  const padding = lengthProps("px", {
    base: auto || value === "none" ? undefined : slots.base,
    md: resolve(slots.md), lg: resolve(slots.lg),
  }, basis);
  const tokens = auto || slots.md === "auto" || slots.lg === "auto";
  return {
    className: [
      auto && "px-(--ptry-gutter)",
      tokens && "[--ptry-gutter:var(--layout-gutter-narrow)]",
      tokens && (basis === "container" ? "@min-[56rem]:[--ptry-gutter:var(--layout-gutter)]" : "lg:[--ptry-gutter:var(--layout-gutter)]"),
      padding.className,
    ],
    style: padding.style,
  };
}

// CSS handles classes. Only inline shorthands need their first top-level value.
export function trackSpacing(name: string, inline?: { gap?: string | number; rowGap?: string | number }) {
  const value = inline?.rowGap || inline?.rowGap === 0 ? inline.rowGap : inline?.gap;
  if (value == null || value === "") return;
  if (typeof value === "number") return { [name]: value + "px" };
  const text = value.trim();
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth--;
    else if (!depth && /\s/.test(text[i])) return { [name]: text.slice(0, i) };
  }
  return { [name]: text };
}

// A two-axis shorthand is valid as a native gap but cannot be substituted
// into a single margin. Preserve native flow for these custom compositions.
export function hasPairedGap(classes?: string) {
  return classes?.split(/\s+/).some(token => {
    const value = /(?:^|:)!?gap-\[(.+)\]!?$/.exec(token)?.[1];
    if (!value) return false;
    let depth = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === "(") depth++;
      if (value[i] === ")") depth--;
      if (!depth && value[i] === "_" && value[i - 1] !== "\\") return true;
    }
    return false;
  }) ?? false;
}

// Keep every responsive utility literal so Tailwind can discover it in installed source.
// Each breakpoint gets its own variable. A class override only wins at its own scope.
const fluid = {
  "gap": "gap-(--ptry-fluid-gap) md:gap-(--ptry-fluid-gap-md) lg:gap-(--ptry-fluid-gap-lg) @min-[42rem]:gap-(--ptry-fluid-gap-md) @min-[56rem]:gap-(--ptry-fluid-gap-lg)",
  "gap-x": "gap-x-(--ptry-fluid-gap-x) md:gap-x-(--ptry-fluid-gap-x-md) lg:gap-x-(--ptry-fluid-gap-x-lg) @min-[42rem]:gap-x-(--ptry-fluid-gap-x-md) @min-[56rem]:gap-x-(--ptry-fluid-gap-x-lg)",
  "gap-y": "gap-y-(--ptry-fluid-gap-y) md:gap-y-(--ptry-fluid-gap-y-md) lg:gap-y-(--ptry-fluid-gap-y-lg) @min-[42rem]:gap-y-(--ptry-fluid-gap-y-md) @min-[56rem]:gap-y-(--ptry-fluid-gap-y-lg)",
  "width": "w-(--ptry-fluid-width) md:w-(--ptry-fluid-width-md) lg:w-(--ptry-fluid-width-lg) @min-[42rem]:w-(--ptry-fluid-width-md) @min-[56rem]:w-(--ptry-fluid-width-lg)",
  "limit": "max-w-(--ptry-fluid-limit) md:max-w-(--ptry-fluid-limit-md) lg:max-w-(--ptry-fluid-limit-lg) @min-[42rem]:max-w-(--ptry-fluid-limit-md) @min-[56rem]:max-w-(--ptry-fluid-limit-lg)",
  "p": "p-(--ptry-fluid-p) md:p-(--ptry-fluid-p-md) lg:p-(--ptry-fluid-p-lg) @min-[42rem]:p-(--ptry-fluid-p-md) @min-[56rem]:p-(--ptry-fluid-p-lg)",
  "px": "px-(--ptry-fluid-px) md:px-(--ptry-fluid-px-md) lg:px-(--ptry-fluid-px-lg) @min-[42rem]:px-(--ptry-fluid-px-md) @min-[56rem]:px-(--ptry-fluid-px-lg)",
  "py": "py-(--ptry-fluid-py) md:py-(--ptry-fluid-py-md) lg:py-(--ptry-fluid-py-lg) @min-[42rem]:py-(--ptry-fluid-py-md) @min-[56rem]:py-(--ptry-fluid-py-lg)",
} as const;

export function lengthProps(key: keyof typeof fluid, value?: Responsive<string>, basis?: Basis, fallback?: string) {
  const style: Record<string, string> = {};
  const slots = typeof value === "string" ? { base: value } : value;
  const table: Record<string, string> = classes[key];
  const className = (["base", "md", "lg"] as const).map((at, i) => {
    const v = slots?.[at] ?? (i === 0 ? fallback : undefined);
    if (!v) return;
    const index = i && basis === "container" ? i + 2 : i;
    if (Object.hasOwn(table, v)) return table[v].split(" ")[index];
    style["--ptry-fluid-" + key + (i ? "-" + at : "")] = v;
    return fluid[key].split(" ")[index];
  }).filter(Boolean).join(" ");
  return { className, style };
}

export type Gap = Responsive<Space | (string & {})>;

// Split the shorthand only when one axis is overridden. Spaces inside CSS
// functions belong to the function, including nested calc() and var() fallbacks.
function onAxis(common: Gap | undefined, horizontal: boolean): Gap | undefined {
  const part = (v?: string) => {
    if (!v || Object.hasOwn(classes.gap, v)) return v;
    const first = trackSpacing("first", { gap: v })?.first;
    if (!first) return v;
    const second = v.trim().slice(first.length).trim();
    return !horizontal || !second ? first : second;
  };
  if (!common || typeof common === "string") return part(common);
  return { base: part(common.base), md: part(common.md), lg: part(common.lg) };
}

export function spacingProps(kind: "gap" | "p", common?: Gap, x?: Gap, y?: Gap, basis?: Basis, fallback?: Space) {
  if (!x && !y) return lengthProps(kind, common, basis, fallback);
  const horizontal = lengthProps(kind === "p" ? "px" : "gap-x", axis(onAxis(common, true), x), basis, fallback);
  const vertical = lengthProps(kind === "p" ? "py" : "gap-y", axis(onAxis(common, false), y), basis, fallback);
  return { className: [horizontal.className, vertical.className], style: { ...horizontal.style, ...vertical.style } };
}

export function gapProps(common?: Gap, x?: Gap, y?: Gap, basis?: Basis, fallback?: Space) {
  return spacingProps("gap", common, x, y, basis, fallback);
}

export function widthProps(width?: Responsive<Width | (string & {})>, basis?: Basis, fallback?: Width) {
  return lengthProps("width", width, basis, fallback);
}
