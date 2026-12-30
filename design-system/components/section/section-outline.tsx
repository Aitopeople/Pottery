import * as React from "react";

type Level = 1 | 2 | 3 | 4 | 5 | 6;
const Outline = React.createContext<Level>(1);

export function useHeadingLevel() {
  return React.useContext(Outline);
}

/** Only deliberate document sections affect the outline. */
export function HeadingScope({ level, children }: { level?: Level; children: React.ReactNode }) {
  const parent = useHeadingLevel();
  return <Outline.Provider value={level ?? Math.min(parent + 1, 6) as Level}>{children}</Outline.Provider>;
}
