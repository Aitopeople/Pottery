import type { SVGProps } from "react";

const base = (props: SVGProps<SVGSVGElement>) => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...props,
});

export const PaletteIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4Z" />
    <circle cx="7.5" cy="11" r="1" fill="currentColor" />
    <circle cx="10" cy="7" r="1" fill="currentColor" />
    <circle cx="15" cy="7.5" r="1" fill="currentColor" />
  </svg>
);

export const ComponentsIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
);

export const DriftIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 4 2.8 19.5h18.4L12 4Z" />
    <path d="M12 10v4.2" />
    <circle cx="12" cy="17" r=".6" fill="currentColor" />
  </svg>
);

export const FolderIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z" />
  </svg>
);

export const InfoIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5" />
    <circle cx="12" cy="8" r=".6" fill="currentColor" />
  </svg>
);

export const ResetIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ width: 14, height: 14, ...p })}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6" />
    <path d="M4 4v4.6h4.6" />
  </svg>
);

export const Logo = () => (
  <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
    <path d="M9 6h14l-2 5c3 1.5 5 4.6 5 8.2C26 24.6 21.5 28 16 28S6 24.6 6 19.2c0-3.6 2-6.7 5-8.2L9 6Z" fill="#2f6fed" />
    <path d="M11 6h10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Small diagrams for the density and shape preset cards. */
export const DensityGlyph = ({ compact }: { compact: boolean }) => (
  <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden>
    {(compact ? [3, 10, 17, 24] : [4, 14, 24]).map((y) => (
      <rect key={y} x="4" y={y - 2} width="32" height={compact ? 4 : 6} rx="1.5" fill="currentColor" opacity={y === (compact ? 3 : 4) ? 0.9 : 0.45} />
    ))}
  </svg>
);

export const ShapeGlyph = ({ radius }: { radius: number }) => (
  <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden>
    <rect x="6" y="4" width="28" height="20" rx={radius} fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const InspectIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ width: 16, height: 16, ...p })}>
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

const small = (p: SVGProps<SVGSVGElement>) => base({ width: 18, height: 18, ...p });

export const MoonIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </svg>
);

export const SunIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </svg>
);

export const DesktopIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M9 20h6M12 16v4" />
  </svg>
);

export const PhoneIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18.5h2" />
  </svg>
);

export const ExpandIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
  </svg>
);

export const CollapseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <path d="M20 4l-6 6M14 5v5h5M4 20l6-6M10 19v-5H5" />
  </svg>
);

export const RotateIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...small(p)}>
    <rect x="4" y="9" width="16" height="11" rx="2" />
    <path d="M8 5.5A6 6 0 0 1 16.5 6M16.5 3v3h-3" />
  </svg>
);

const tiny = (p: SVGProps<SVGSVGElement>) => base({ width: 16, height: 16, strokeWidth: 1.6, ...p });

export const ChevronIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...tiny({ width: 12, height: 12, strokeWidth: 2, ...p })}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const FolderIcon16 = (p: SVGProps<SVGSVGElement>) => (
  <svg {...tiny(p)}>
    <path d="M3.5 7.5v10a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-7l-2-2.5h-4a2 2 0 0 0-2 2Z" />
  </svg>
);

export const FolderOpenIcon16 = (p: SVGProps<SVGSVGElement>) => (
  <svg {...tiny(p)}>
    <path d="M3.5 17.5v-11a2 2 0 0 1 2-2h4l2 2.5h6a2 2 0 0 1 2 2V10" />
    <path d="M3.5 17.5 6 11.3A2 2 0 0 1 7.9 10h12.2a1 1 0 0 1 .9 1.4l-2.4 6.8a2 2 0 0 1-1.9 1.3H5.5a2 2 0 0 1-2-2Z" />
  </svg>
);

export const FileIcon16 = (p: SVGProps<SVGSVGElement>) => (
  <svg {...tiny(p)}>
    <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3.5V8h4.5" />
  </svg>
);

export const SearchIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...tiny(p)}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4.5-4.5" />
  </svg>
);

export const HistoryIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
    <path d="M3.5 4.5v4h4" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const PagesIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
    <path d="M4 8.5h16M8 12.5h8M8 16h5" />
  </svg>
);
