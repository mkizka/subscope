import { AppLayout } from "@/app/components/app-layout";
import { ProfileContainer } from "@/app/features/profile/profile-container";

type Props = {
  handle: string;
};

export function ProfilePage({ handle }: Props) {
  return (
    <AppLayout>
      <ProfileContainer key={handle} handle={handle} />
    </AppLayout>
  );
}
