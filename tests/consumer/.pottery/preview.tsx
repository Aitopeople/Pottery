// Pottery 미리보기 설정: 전역 스타일과 Provider를 여기서 감싼다.
// .storybook/preview가 있으면 그 decorators를 대신 쓴다.
import type { ReactNode } from "react";

export const decorators: ((story: () => ReactNode) => ReactNode)[] = [];
