import { AppLayout } from "@/app/components/app-layout";
import { ComposeContainer } from "@/app/features/post/post-form-container";

export function ComposePage() {
  return (
    <AppLayout hideTabs>
      <ComposeContainer />
    </AppLayout>
  );
}
