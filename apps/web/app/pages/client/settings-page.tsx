import { ThreeColumnLayout } from "@/app/components/three-column-layout";
import { SettingsContainer } from "@/app/features/settings/settings-container";

type Props = {
  accountUrl: string | null;
  serverHost: string;
};

export function SettingsPage({ accountUrl, serverHost }: Props) {
  return (
    <ThreeColumnLayout hideCompose>
      <SettingsContainer accountUrl={accountUrl} serverHost={serverHost} />
    </ThreeColumnLayout>
  );
}
