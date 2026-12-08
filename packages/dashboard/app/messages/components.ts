export const en = {
  title: "Components",
  defaultValue: "Default",
  inspectHint: "Click a component in the preview to edit its props here. Press Esc to deselect.",
  component: "Component",
  modified: "Modified from original",
  installed: (version: string) => `Installed v${version}`,
  stories: "Stories",
  tabs: {
    props: "Props",
    spec: "Spec",
    tokens: "Tokens",
  },
  noPropsPage: "This is the page file rendered as is. Turn on Pick element above and click the component to edit.",
  noPropsComposed: "This story draws its own composition, so it has no props to change. Use Pick element to edit the components inside.",
  noProps: "No editable props.",
  resetArgs: "Reset to story values",
};

export const ko: typeof en = {
  title: "컴포넌트",
  defaultValue: "기본값",
  inspectHint: "미리보기에서 컴포넌트를 클릭하면 여기서 props를 바꿀 수 있다. Esc로 선택을 푼다.",
  component: "컴포넌트",
  modified: "원본 대비 수정됨",
  installed: (version) => `설치됨 v${version}`,
  stories: "예제",
  tabs: {
    props: "Props",
    spec: "명세",
    tokens: "토큰",
  },
  noPropsPage: "페이지 파일을 그대로 띄운 화면이다. 위의 요소 선택을 켜고 고칠 컴포넌트를 누른다.",
  noPropsComposed: "직접 그린 조합 예제라 바꿀 props가 없다. 요소 선택으로 안의 컴포넌트를 고친다.",
  noProps: "바꿀 수 있는 props가 없다.",
  resetArgs: "예제 값으로 되돌리기",
};
