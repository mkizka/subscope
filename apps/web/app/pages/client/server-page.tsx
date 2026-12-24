import { AppLayout } from "@/app/components/app-layout";
import { AccountsContainer } from "@/app/features/profile/accounts-container";
import { ServerInfoContainer } from "@/app/features/server/server-info-container";

export function ServerPage() {
  return (
    <AppLayout>
      <ServerInfoContainer />
      <AccountsContainer />
    </AppLayout>
  );
}
