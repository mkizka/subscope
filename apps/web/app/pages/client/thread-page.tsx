import { AppLayout } from "@/app/components/app-layout";
import { ThreadViewContainer } from "@/app/features/thread/thread-view-container";

type Props = {
  handle: string;
  rkey: string;
};

export function ThreadPage(props: Props) {
  return (
    <AppLayout>
      <ThreadViewContainer {...props} />
    </AppLayout>
  );
}
