import { useSubmit } from "react-router";

import { useMe } from "@/app/features/navigation/side-nav-container";
import { disablePush } from "@/app/lib/push-setting";
import { useServerHost } from "@/app/lib/use-server-host";

import { PushSettingContainer } from "./push-setting-container";
import { Settings } from "./settings";
import { WritePermissionContainer } from "./write-permission-container";

export function SettingsContainer({
  accountUrl,
}: {
  accountUrl: string | null;
}) {
  const me = useMe();
  const serverHost = useServerHost();
  const submit = useSubmit();

  const logout = async () => {
    // ログアウトした人の通知がこの端末に届き続けないよう、ログアウトの前に購読を解除する
    await disablePush().catch(() => {});
    await submit(null, { method: "post", action: "/oauth/logout" });
  };

  const leave = async () => {
    await disablePush().catch(() => {});
    await submit(null, { method: "post", action: "/settings" });
  };

  return (
    <Settings
      avatarUrl={me?.avatarUrl}
      displayName={me?.displayName}
      handle={me?.handle}
      accountUrl={accountUrl}
      serverHost={serverHost}
      isAdmin={me?.isAdmin !== false}
      writePermission={<WritePermissionContainer />}
      pushSetting={<PushSettingContainer />}
      onLogout={() => void logout()}
      onLeave={() => void leave()}
    />
  );
}
