import type { Format } from "@/lib/format";
import type { InboxContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): InboxContent => ({
  title: f.text({ en: "Inbox", ko: "받은편지함" }),
  messages: [
    {
      id: "m-18",
      receivedAt: "2026-06-18T16:10:00+09:00",
      read: false,
      sender: f.text({ en: "Exhibitions", ko: "전시기획팀" }),
      subject: f.text({ en: "Two prints changed places in the east gallery", ko: "동관 전시실의 판화 두 점 위치가 바뀌었어요" }),
      body: f.text({
        en: "We swapped the two prints beside the window to keep the blue ink out of direct sunlight.\n\nPlease check the new order before printing the wall labels. The numbers on the floor plan are up to date.",
        ko: "파란 잉크가 햇빛에 바래지 않도록 창가에 걸린 판화 두 점의 위치를 맞바꿨어요.\n\n작품 설명을 인쇄하기 전에 새 순서를 확인해 주세요. 배치도에 바뀐 번호를 표시해 두었어요.",
      }),
      resource: {
        label: f.text({ en: "View the east gallery plan", ko: "동관 배치도 보기" }),
        description: f.text({ en: "From the entrance, hang Low Tide on the left and Reed Bed on the right, next to the window.", ko: "입구에서 바라볼 때 왼쪽에 〈썰물〉을, 오른쪽 창가에 〈갈대밭〉을 걸어요." }),
      },
    },
    {
      id: "m-17",
      receivedAt: "2026-06-17T13:45:00+09:00",
      read: false,
      sender: f.text({ en: "Visitor services", ko: "관람지원팀" }),
      subject: f.text({ en: "A quieter route for the morning tour", ko: "오전 해설은 조용한 관람 동선으로 진행해요" }),
      body: f.text({ en: "The atrium is booked for a rehearsal. Please meet visitors at the garden entrance and begin in the ceramics room.", ko: "중앙홀에서 리허설이 열려요. 정원 입구에서 관람객을 맞이한 뒤 도자 전시실에서 해설을 시작해 주세요." }),
      resource: {
        label: f.text({ en: "View the tour route", ko: "해설 동선 보기" }),
        description: f.text({ en: "Garden entrance → Ceramics → East gallery → Reading room. The lift is opposite the garden entrance.", ko: "정원 입구 → 도자 전시실 → 동관 → 열람실 순서예요. 정원 입구 맞은편에 엘리베이터가 있어요." }),
      },
    },
    {
      id: "m-16",
      receivedAt: "2026-06-16T12:10:00+09:00",
      read: true,
      sender: f.text({ en: "Conservation", ko: "보존관리팀" }),
      subject: f.text({ en: "The sketchbooks are back on display", ko: "작가의 스케치북을 다시 전시해요" }),
      body: f.text({ en: "We finished checking the bindings and returned both volumes to the reading room. The cases now show the river studies.", ko: "제본 상태를 확인하고 두 권 모두 열람실 진열장에 돌려놓았어요. 이번에는 강변 풍경을 그린 페이지를 펼쳐 두었어요." }),
    },
    {
      id: "m-15",
      receivedAt: "2026-06-15T11:30:00+09:00",
      read: true,
      sender: f.text({ en: "Publications", ko: "출판팀" }),
      subject: f.text({ en: "The first catalogue proofs are ready", ko: "전시 도록 첫 교정본이 나왔어요" }),
      body: f.text({ en: "A copy is waiting on the long table in the library. Please mark any changes to the artist credits in pencil.", ko: "자료실 긴 테이블에 교정본을 두었어요. 작가 표기를 고칠 곳이 있으면 연필로 표시해 주세요." }),
    },
  ],
});
