import { useSubmit } from "react-router";

import { useMe } from "@/app/features/navigation/side-nav-container";
import { disablePush } from "@/app/lib/push-setting";

import { PushSettingContainer } from "./push-setting-container";
import { Settings } from "./settings";

export function SettingsContainer({
  accountUrl,
  serverHost,
}: {
  accountUrl: string | null;
  serverHost: string;
}) {
  const me = useMe();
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
      pushSetting={<PushSettingContainer />}
      onLogout={() => void logout()}
      onLeave={() => void leave()}
    />
  );
}
