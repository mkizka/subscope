import { AppLayout } from "@/app/components/app-layout";
import { NotificationPanelContainer } from "@/app/features/notification/notification-panel-container";

export function NotificationsPage() {
  return (
    <AppLayout>
      <NotificationPanelContainer />
    </AppLayout>
  );
}
