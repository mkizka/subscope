import { Drawer } from "./drawer";
import { useMe } from "./side-nav-container";

export function DrawerContainer() {
  const me = useMe();

  return (
    <Drawer
      avatarUrl={me?.avatarUrl}
      displayName={me?.displayName}
      handle={me?.handle}
      profileId={me?.profileId}
      isAdmin={me?.isAdmin}
    />
  );
}
