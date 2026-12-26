import { useLocation, useNavigation } from "react-router";
import { z } from "zodV4";

import { useMe } from "@/app/features/navigation/side-nav-container";

import { WritePermission } from "./write-permission";

export const grantSchema = z.object({
  returnTo: z.string().regex(/^\/(?![/\\])[^\s\\]*$/),
});

export function WritePermissionContainer() {
  const me = useMe();
  const { pathname, search } = useLocation();
  const navigation = useNavigation();
  return (
    <WritePermission
      canWrite={me?.canWrite !== false}
      returnTo={pathname + search}
      loading={navigation.formAction === "/oauth/grant"}
    />
  );
}
