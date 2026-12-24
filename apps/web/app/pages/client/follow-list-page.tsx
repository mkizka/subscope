import { AppLayout } from "@/app/components/app-layout";
import { FollowListContainer } from "@/app/features/profile/follow-list-container";

type Props = {
  handle: string;
  kind: "follows" | "followers";
};

export function FollowListPage({ handle, kind }: Props) {
  return (
    <AppLayout>
      <FollowListContainer handle={handle} kind={kind} />
    </AppLayout>
  );
}
