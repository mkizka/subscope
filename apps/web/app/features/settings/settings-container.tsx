import { useSubmit } from "react-router";

import { useMe } from "@/app/features/navigation/side-nav-container";
import { disablePush } from "@/app/lib/push-setting";
import { useServerDid } from "@/app/lib/use-server-did";

import { PushSettingContainer } from "./push-setting-container";
import { Settings } from "./settings";
import { WritePermissionContainer } from "./write-permission-container";

export function SettingsContainer() {
  const me = useMe();
  const serverDid = useServerDid();
  const submit = useSubmit();

  const endSession = async (action: string) => {
    // ログアウトした人の通知がこの端末に届き続けないよう、ログアウトの前に購読を解除する
    await disablePush().catch(() => {});
    window.addEventListener("pageshow", () => window.location.reload());
    await submit(null, { method: "post", action });
  };

  return (
    <Settings
      avatarUrl={me?.avatarUrl}
      displayName={me?.displayName}
      handle={me?.handle}
      accountUrl={me?.accountUrl}
      serverDid={serverDid}
      isAdmin={me?.isAdmin !== false}
      writePermission={<WritePermissionContainer />}
      pushSetting={<PushSettingContainer />}
      onLogout={() => void endSession("/oauth/logout")}
      onLeave={() => void endSession("/settings")}
    />
  );
}
