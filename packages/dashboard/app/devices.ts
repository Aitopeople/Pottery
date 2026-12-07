/**
 * Representative devices for the mobile preview, in CSS pixels (portrait). Sources: Apple and Google
 * spec sheets as compiled by screensize.io, webmobilefirst.com and doesitfit.lol (checked 2026-12).
 * Samsung Ultra models report different widths depending on the display scaling setting; the value
 * here is the default ("standard") scaling. Galaxy Z Fold7 sizes follow DeviceAtlas and Hoverify
 * (DPR 2.625 on the 1968×2184 inner and 1080×2520 cover panels). iPhone Duo sizes are the Safari 27.1
 * viewports WebKit published at launch (webkit.org/blog/18486); heights are the large viewport (lvh).
 */
export interface Device {
  id: string;
  brand: string;
  name: string;
  width: number;
  height: number;
  /** Corner radius of the screen, for the frame. */
  radius: number;
  /** Unfolded foldables draw the hinge line across the middle of the screen. */
  fold?: boolean;
  /** Landscape size when it is not the portrait size swapped (Safari moves its controls on iPhone Duo). */
  landscape?: { width: number; height: number };
  kind: "phone" | "tablet";
}

export const DEVICES: Device[] = [
  { id: "iphone-17-pro-max", brand: "Apple", name: "iPhone 17 Pro Max", width: 440, height: 956, radius: 55, kind: "phone" },
  { id: "iphone-17-pro", brand: "Apple", name: "iPhone 17 · 17 Pro", width: 402, height: 874, radius: 55, kind: "phone" },
  { id: "iphone-air", brand: "Apple", name: "iPhone Air", width: 420, height: 912, radius: 55, kind: "phone" },
  { id: "iphone-16e", brand: "Apple", name: "iPhone 16e", width: 390, height: 844, radius: 47, kind: "phone" },
  { id: "iphone-se", brand: "Apple", name: "iPhone SE", width: 375, height: 667, radius: 0, kind: "phone" },
  { id: "iphone-duo-cover", brand: "Apple", name: "iPhone Duo (접은 화면)", width: 382, height: 618, radius: 40, kind: "phone", landscape: { width: 594, height: 406 } },
  { id: "iphone-duo-open", brand: "Apple", name: "iPhone Duo (펼친 화면)", width: 669, height: 902, radius: 28, kind: "phone", fold: true, landscape: { width: 951, height: 620 } },
  { id: "galaxy-s25-ultra", brand: "Samsung", name: "Galaxy S25 Ultra", width: 412, height: 891, radius: 24, kind: "phone" },
  { id: "galaxy-s25", brand: "Samsung", name: "Galaxy S25", width: 360, height: 780, radius: 40, kind: "phone" },
  { id: "galaxy-z-fold7-cover", brand: "Samsung", name: "Galaxy Z Fold7 (접은 화면)", width: 412, height: 960, radius: 28, kind: "phone" },
  { id: "galaxy-z-fold7-open", brand: "Samsung", name: "Galaxy Z Fold7 (펼친 화면)", width: 750, height: 832, radius: 20, kind: "phone", fold: true },
  { id: "pixel-10", brand: "Google", name: "Pixel 10", width: 412, height: 923, radius: 44, kind: "phone" },
  { id: "ipad-mini", brand: "태블릿", name: "iPad mini", width: 744, height: 1133, radius: 22, kind: "tablet" },
  { id: "ipad-air-11", brand: "태블릿", name: "iPad Air 11", width: 820, height: 1180, radius: 18, kind: "tablet" },
];

export const DEFAULT_DEVICE = "iphone-17-pro";

export const deviceGroups = () => {
  const groups = new Map<string, Device[]>();
  for (const d of DEVICES) groups.set(d.brand, [...(groups.get(d.brand) ?? []), d]);
  return [...groups].map(([label, list]) => ({ label, options: list.map((d) => ({ label: `${d.name}  ${d.width}×${d.height}`, value: d.id })) }));
};
