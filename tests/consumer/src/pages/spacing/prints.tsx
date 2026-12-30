import { useState } from "react";
import { Heart } from "lucide-react";
import { SimpleGrid } from "@/components/ui/simple-grid";
import { Container } from "@/components/ui/container";
import { Stack } from "@/components/ui/stack";
import { Button } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";

const prints = [
  ["Bloom", 32, "flower"], ["Tide", 28, "wave"], ["Interval", 35, "arch"], ["Orchard", 28, "pear"],
  ["Orbit", 32, "orbit"], ["Noon", 35, "sun"], ["Fold", 28, "fold"], ["Petal", 32, "petal"],
] as const;

function Artwork({ motif }: { motif: typeof prints[number][2] }) {
  const circle = Array.from({ length: 12 }, (_, i) => i);
  const paper = { flower: "#ff562b", wave: "#1949c6", arch: "#f9b6c7", pear: "#ffdf5c",
    orbit: "#1d202c", sun: "#bcdbef", fold: "#d3c5fe", petal: "#b8d89c" };
  return <svg aria-hidden="true" viewBox="0 0 240 300" className="poster-art">
    <rect width="240" height="300" fill={paper[motif]}/>
    {motif === "flower" && <g fill="#fff3d5">
      {circle.map(i => <ellipse key={i} cx="120" cy="79" rx="20" ry="60" transform={`rotate(${i * 30 + 10} 120 150)`}/>)}
      <circle cx="120" cy="150" r="38" fill="#251e19"/>
    </g>}
    {motif === "wave" && <g stroke="#f9f1d9" strokeWidth="9" fill="none">
      {circle.map(i => <path key={i} d="M-12 76 C80 136 150 -41 254 26" transform={`translate(0 ${i * 18})`}/>)}
    </g>}
    {motif === "arch" && <g fill="#45132d">
      {[0, 1, 2].map(i => <path key={i} d="M22 102V90A68 68 0 0 1 90 22H218V34A68 68 0 0 1 150 102Z" transform={`translate(0 ${i * 88})`}/>)}
    </g>}
    {motif === "pear" && <>
      <path d="M115 113Q129 49 102 24" fill="none" stroke="#223c27" strokeWidth="7"/>
      <path d="M116 72Q120 8 205 34Q169 87 116 72" fill="#223c27"/>
      <path d="M120 78C61 78 89 120 46 171S47 279 115 267C200 284 222 211 175 162C141 124 172 84 120 78Z" fill="#146035"/>
    </>}
    {motif === "orbit" && <g fill="none" stroke="#ecff68" strokeWidth="3">
      {circle.map(i => <ellipse key={i} cx="120" cy="150" rx="49" ry="124" transform={`rotate(${i * 15} 120 150)`}/>)}
    </g>}
    {motif === "sun" && <>
      <circle cx="120" cy="113" r="76" fill="#fc4c23"/>
      {circle.map(i => <path key={i} d={`M0 ${160 + i * 13}h240`} stroke="#183da5" strokeWidth={i + 2}/>)}
    </>}
    {motif === "fold" && [0, 1, 2, 3].map(i =>
      <path key={i} d="M22 86 115 22H218L125 86Z" fill={i % 2 ? "#f84d2b" : "#49239b"} transform={`translate(0 ${i * 64})`}/>)}
    {motif === "petal" && <g fill="#0c4825">
      {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={i} cx="120" cy="86" rx="40" ry="65" transform={`rotate(${i * 60} 120 150)`}/>)}
      <circle cx="120" cy="150" r="38" fill="#ed9cc7"/>
    </g>}
  </svg>;
}

export function Prints() {
  const [favorites, update] = useState<string[]>([]);
  const [onlySaved, filter] = useState(false);
  const [byPrice, sort] = useState(false);
  const copy = useLabels({
    ko: { heading: "아트 포스터", all: "전체", liked: "찜한 작품", save: "찜하기", popular: "추천순", price: "낮은 가격순", order: "정렬", empty: "하트를 누른 포스터가 여기에 모입니다.", unit: "원" },
    en: { heading: "Art prints", all: "All prints", liked: "Favorites", save: "Favorite", popular: "Featured", price: "Price, low to high", order: "Sort", empty: "Tap a heart to save a print here.", unit: " KRW" },
  });
  const shown = prints.filter(([title]) => !onlySaved || favorites.includes(title));
  if (byPrice) shown.sort((a, b) => a[1] - b[1]);
  return <main className="spacing-demo print-store">
    <Container size="none" gutter="clamp(1rem, 4.4vw, 5rem)">
      <header className="demo-mast"><strong className="shop-brand">paper<span>✳</span>club</strong>
        <span className="shop-edition">SEOUL &nbsp; / &nbsp; VOL. 03</span>
      </header>
      <h1>{copy.heading}<sup>{shown.length}</sup></h1>
      <div className="shop-bar">
        <Stack direction="row" gap="xs" wrap>
          {[false, true].map(saved => <Button key={String(saved)} unstyled className="shop-filter"
            aria-pressed={saved === onlySaved} onClick={() => filter(saved)}>
            {saved ? copy.liked + " " + favorites.length : copy.all}
          </Button>)}
        </Stack>
        <select aria-label={copy.order} value={byPrice ? "price" : "popular"} onChange={e => sort(e.target.value === "price")}>
          <option value="popular">{copy.popular}</option><option value="price">{copy.price}</option>
        </select>
      </div>
      <SimpleGrid data-guide="catalog" repeat="auto-fill" minChildWidth="clamp(9rem, 20vw, 18rem)"
        rowGap={{ base: "lg", md: "block" }} columnGap="clamp(0.75rem, 1.65vw, 2rem)">
        {shown.map(([title, price, motif]) => {
          const loved = favorites.includes(title);
          return <article key={title}>
            <div className="poster-mount"><Artwork motif={motif}/></div>
            <div className="shop-name">
              <div><h2>{title}</h2><p>{(price * 1000).toLocaleString("en-US")}{copy.unit}</p></div>
              <Button unstyled aria-pressed={loved} aria-label={title + " " + copy.save} onClick={() =>
                update(loved ? favorites.filter(f => f !== title) : [...favorites, title])}>
                <Heart size={18} fill={loved ? "currentColor" : "none"}/>
              </Button>
            </div>
          </article>;
        })}
      </SimpleGrid>
      {!shown.length && <p className="empty-prints" role="status">{copy.empty}</p>}
    </Container>
  </main>;
}
