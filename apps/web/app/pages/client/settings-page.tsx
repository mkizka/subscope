import { AppLayout } from "@/app/components/app-layout";
import { SettingsContainer } from "@/app/features/settings/settings-container";

type Props = {
  accountUrl: string | null;
};

export function SettingsPage({ accountUrl }: Props) {
  return (
    <AppLayout>
      <SettingsContainer accountUrl={accountUrl} />
    </AppLayout>
  );
}
