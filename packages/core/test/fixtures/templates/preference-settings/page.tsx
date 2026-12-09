import { PageShell } from "@/components/ui/page-shell";
import { content } from "./content";
import { SettingsSection } from "./parts/SettingsSection";

export default function PreferenceSettingsPage() {
  return (
    <PageShell title="Settings">
      <SettingsSection />
    </PageShell>
  );
}
