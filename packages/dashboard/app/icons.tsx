/**
 * Dashboard icons. UI icons come from lucide-react (bundled into the app, so product projects never
 * install it for the dashboard); the names below keep the dashboard's own vocabulary and default sizes.
 * The logo and the density / shape preview glyphs are illustrations, not icons, and stay hand-drawn.
 */
import {
  Accessibility,
  CopyCheck,
  ChevronRight,
  Crosshair,
  File,
  Folder,
  FolderOpen,
  History,
  Info,
  LayoutGrid,
  LayoutPanelTop,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCwSquare,
  Search,
  Smartphone,
  Sun,
  TriangleAlert,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/** A lucide icon with this dashboard's default size and stroke; callers can still override both. */
const icon = (Glyph: LucideIcon, size: number, strokeWidth = 1.75) => {
  const Icon = (p: LucideProps) => <Glyph size={size} strokeWidth={strokeWidth} aria-hidden {...p} />;
  Icon.displayName = `${Glyph.displayName ?? "Lucide"}Icon`;
  return Icon;
};

// Rail (20px)
export const PaletteIcon = icon(Palette, 20);
export const ComponentsIcon = icon(LayoutGrid, 20);
export const PagesIcon = icon(LayoutPanelTop, 20);
export const DriftIcon = icon(TriangleAlert, 20);
export const FolderIcon = icon(Folder, 20);
export const CleanupIcon = icon(CopyCheck, 20);
export const HistoryIcon = icon(History, 20);
export const InfoIcon = icon(Info, 20);

// Preview toolbar (18px)
export const MoonIcon = icon(Moon, 18);
export const SunIcon = icon(Sun, 18);
export const DesktopIcon = icon(Monitor, 18);
export const PhoneIcon = icon(Smartphone, 18);
export const ExpandIcon = icon(Maximize2, 18);
export const CollapseIcon = icon(Minimize2, 18);
export const RotateIcon = icon(RotateCwSquare, 18);
/** The OS puts "reduce motion" under accessibility; the toggle emulates that setting. */
export const ReduceMotionIcon = icon(Accessibility, 18);
export const ReplayIcon = icon(RefreshCw, 18);

// Small controls and the project tree (12–16px)
export const InspectIcon = icon(Crosshair, 16);
export const ResetIcon = icon(RotateCcw, 14);
export const ChevronIcon = icon(ChevronRight, 12, 2);
export const FolderIcon16 = icon(Folder, 16, 1.6);
export const FolderOpenIcon16 = icon(FolderOpen, 16, 1.6);
export const FileIcon16 = icon(File, 16, 1.6);
export const SearchIcon = icon(Search, 16, 1.6);

export const Logo = () => (
  <svg width="30" height="30" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
    <rect x="8" y="4" width="16" height="3" rx="1.5" />
    <path d="M10.5 8.5h11l.5 2.5c3.2 1.9 5 4.7 5 8.2 0 4.6-3.3 7.2-7 8.8h-8c-3.7-1.6-7-4.2-7-8.8 0-3.5 1.8-6.3 5-8.2z" />
    <path d="M9.5 19c0-1.9 1.2-3.6 2.8-4.4" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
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
