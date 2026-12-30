import { CopyButton } from "@/components/ui/copy-button";
export default { title: "Actions/Copy Button", component: CopyButton };
export const Default = { render: () => <div className="flex flex-wrap items-center gap-sm">
  <code>DEMO-2048</code><CopyButton value="DEMO-2048"/>
</div> };
