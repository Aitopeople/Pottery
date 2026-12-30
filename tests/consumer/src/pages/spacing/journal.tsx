import { useState } from "react";
import { ArrowDown, Bookmark, MountainSnow } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Grid, GridItem } from "@/components/ui/grid";
import { Stack } from "@/components/ui/stack";
import { Button } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";
import lake from "./lake.jpg";

export function Journal() {
  const [saved, save] = useState(false);
  const copy = useLabels({
    ko: {
      issue: "여행 기록", location: "이탈리아 · 돌로미티", title: ["호수가", "깨어날 때"],
      lead: "물안개가 걷히기 전, 브라이에스 호숫가를 따라 걸었다. 물 위에 산이 하나 더 생기는 시간이었다.",
      read: "기록 읽기", tag: "보관하기", saved: "보관함에 추가됨", time: "오전 6시 12분",
      alt: "이른 아침 산봉우리 아래 잔잔한 호수와 나무 보트 창고",
      heading: "첫 배가 나가기 전", text: "나무 계단에 앉아 신발 끈을 다시 맸다. 숲에서 떨어진 솔잎 한 장이 호수 위로 원을 그렸다. 물결이 멎자 건너편 산등성이가 다시 또렷해졌다.",
      end: "선착장의 문이 열리고 노가 부딪히는 소리가 들렸다. 나는 물가를 벗어나 숲으로 이어지는 길을 택했다.",
    },
    en: {
      issue: "Field notes", location: "Dolomites, Italy", title: ["The lake", "at dawn"],
      lead: "I followed the shore of Lake Braies before the mist lifted. For a moment, the water held a second mountain.",
      read: "Read the story", tag: "Save story", saved: "Story saved", time: "6:12 am",
      alt: "A wooden boathouse on a still mountain lake in the morning",
      heading: "Before the first boat", text: "I sat on the wooden steps to tie my shoes. A pine needle fell, drawing a circle on the lake. When the ripples faded the ridge came into focus again.",
      end: "The boathouse door opened and oars knocked together. I took the path away from the water and into the trees.",
    },
  });
  return <main className="spacing-demo field-journal">
    <Container size="none" gutter="clamp(1.25rem, 5.5vw, 7rem)">
      <header className="demo-mast">
        <strong className="journal-logo"><MountainSnow size={31} aria-hidden/> Roam</strong>
        <span className="journal-number">{copy.issue} &nbsp; / &nbsp; 08</span>
        <Button unstyled className="save-story" aria-label={copy.tag} aria-pressed={saved} onClick={() => save(!saved)}>
          {saved && <span>{copy.saved}</span>}<Bookmark size={21} fill={saved ? "currentColor" : "none"}/>
        </Button>
      </header>
      <Grid data-guide="journal" columns={{ base: 4, md: 8, lg: 16 }} align="stretch"
        columnGap="clamp(0.75rem, 1.55vw, 1.75rem)" rowGap="lg" className="journal-cover">
        <GridItem span={{ base: 4, md: 3, lg: 6 }} className="journal-heading">
          <p className="journal-label">{copy.location}</p>
          <h1>{copy.title.map(t => <span key={t}>{t}</span>)}</h1>
        </GridItem>
        <GridItem start={{ base: "auto", md: 4, lg: 7 }} span={{ base: 4, md: 5, lg: 10 }}
          rowSpan={{ base: 1, md: 2 }} className="journal-photo">
          <img src={lake} width="1800" height="1200" alt={copy.alt} />
        </GridItem>
        <GridItem span={{ base: 4, md: 3, lg: 5 }} className="journal-intro">
          <Stack gap="lg" align="start">
            <p>{copy.lead}</p>
            <a href="#first-boat">{copy.read}<ArrowDown size={17}/></a>
          </Stack>
        </GridItem>
      </Grid>
      <Grid columns={{ base: 4, md: 8, lg: 16 }} gap="lg" className="journal-body" id="first-boat">
        <GridItem span={{ base: 4, md: 2, lg: 4 }} className="journal-time">{copy.time}</GridItem>
        <GridItem span={{ base: 4, md: 6, lg: 10 }} subgrid>
          <GridItem span="full"><h2>{copy.heading}</h2></GridItem>
          <GridItem span="full"><Stack gap="group"><p>{copy.text}</p><p>{copy.end}</p></Stack></GridItem>
        </GridItem>
      </Grid>
    </Container>
  </main>;
}
