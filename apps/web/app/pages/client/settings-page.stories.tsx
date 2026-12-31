import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { alice, type Data, queryClient } from "@/.storybook/query-client";
import type { PushSettingState } from "@/app/lib/push-setting";
import type { loader as meLoader } from "@/app/routes/api.me";

import { SettingsPage } from "./settings-page";

const pushSetting = (state: PushSettingState) => () => {
  queryClient.setQueryData(["pushSetting"], state);
};

const meta = {
  beforeEach: pushSetting("unavailable"),
  component: SettingsPage,
  parameters: {
    path: "/settings",
    layout: "fullscreen",
  },
} satisfies Meta<typeof SettingsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { beforeEach: pushSetting("off") };

export const PushOn: Story = { beforeEach: pushSetting("on") };

export const PushDenied: Story = { beforeEach: pushSetting("denied") };

export const PushUnsupported: Story = {
  beforeEach: pushSetting("unsupported"),
};

function OpenPopover({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.querySelector<HTMLElement>("[popover]")?.showPopover();
  }, []);

  return children;
}

const withOpenPopover: Decorator = (Story) => (
  <OpenPopover>
    <Story />
  </OpenPopover>
);

export const PushDeniedHelp: Story = {
  beforeEach: pushSetting("denied"),
  decorators: [withOpenPopover],
};

export const PushUnsupportedHelp: Story = {
  beforeEach: pushSetting("unsupported"),
  decorators: [withOpenPopover],
};

export const Account: Story = {
  name: "settings-s1: 自分のアイコン、表示名、ハンドルを表示する",
  beforeEach: () => {
    queryClient.setQueryData<NonNullable<Data<typeof meLoader>>>(["me"], {
      did: alice.did,
      avatarUrl: undefined,
      displayName: alice.displayName,
      handle: alice.handle,
      isAdmin: true,
      canWrite: true,
      accountUrl: "https://bsky.social/account",
    });
  },
  play: async ({ canvasElement }) => {
    const main = within(await within(canvasElement).findByRole("main"));
    const account = within(
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      main.getByText("Alice", { ignore: "dialog *" }).parentElement!
        .parentElement!,
    );

    await expect(account.getByText("Alice")).toBeVisible();
    await expect(account.getByText("@alice.bsky.social")).toBeVisible();
    await expect(account.getByTestId("avatar-fallback")).toBeVisible();
  },
};

export const AccountNote: Story = {
  name: "settings-s2: 「アカウント設定」の下に、認可サーバーのホスト名を使って「{ホスト名} で設定できます」と表示する",
  play: async ({ canvasElement }) => {
    const main = within(await within(canvasElement).findByRole("main"));

    await expect(main.getByText("bsky.social で設定できます")).toBeVisible();
  },
};

export const LogoutDialog: Story = {
  name: "settings-s3: 「ログアウト」を押すと、ログアウトしてよいかを確認するダイアログを開く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "ログアウト" }),
    );

    await expect(
      canvas.getByRole("dialog", { name: "ログアウトしますか？" }),
    ).toBeVisible();
  },
};

const asMember =
  ({ canWrite = true }: { canWrite?: boolean } = {}) =>
  () => {
    queryClient.setQueryData<NonNullable<Data<typeof meLoader>>>(["me"], {
      did: alice.did,
      avatarUrl: undefined,
      displayName: alice.displayName,
      handle: alice.handle,
      isAdmin: false,
      canWrite,
      accountUrl: "https://bsky.social/account",
    });
  };

export const Member: Story = {
  beforeEach: () => {
    pushSetting("off")();
    asMember()();
  },
};

export const LeaveDialog: Story = {
  name: "settings-s4: 「登録を解除」を押すと、解除してよいかを確認するダイアログを開く",
  beforeEach: asMember(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "登録を解除" }),
    );

    await expect(
      canvas.getByRole("dialog", { name: "サーバー登録を解除しますか？" }),
    ).toBeVisible();
  },
};

export const LeaveDisabledForAdmin: Story = {
  name: "settings-s5: 管理者には「登録を解除」を押せない状態で出し、管理者は解除できないことを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole("button", { name: "登録を解除" }),
    ).toBeDisabled();
    await expect(
      canvas.getByText("管理者は登録を解除できません"),
    ).toBeVisible();
  },
};

export const Readonly: Story = {
  beforeEach: () => {
    pushSetting("off")();
    asMember({ canWrite: false })();
  },
};

export const WritePermissionReadonly: Story = {
  name: "settings-s7: 閲覧のみのときは、「書き込み権限」に「許可する」を出す",
  beforeEach: asMember({ canWrite: false }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("書き込み権限")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "許可する" }),
    ).toBeEnabled();
  },
};

export const WritePermissionGranted: Story = {
  name: "settings-s8: 書き込みを許可済みのときは、「許可済み」を押せない状態で出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("書き込み権限")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "許可済み" }),
    ).toBeDisabled();
  },
};

export const ServerDid: Story = {
  name: "settings-s6: 「サーバー」の欄に「{このサーバーのDID} に登録中」と表示する",
  play: async ({ canvasElement }) => {
    const main = within(await within(canvasElement).findByRole("main"));

    await expect(main.getByText("did:web:subsco.me に登録中")).toBeVisible();
  },
};

const pushSwitch = (canvasElement: HTMLElement) =>
  within(canvasElement).findByRole("switch", { name: "プッシュ通知" });

export const PushSettingOff: Story = {
  name: "pushSetting-s1: 受け取らない設定のときは、スイッチをオフにする",
  beforeEach: pushSetting("off"),
  play: async ({ canvasElement }) => {
    await expect(await pushSwitch(canvasElement)).not.toBeChecked();
    await expect(
      within(canvasElement).queryByText(/届けます|通知を許可|使えます/),
    ).toBeNull();
  },
};

export const PushSettingOn: Story = {
  name: "pushSetting-s2: 受け取る設定のときは、スイッチをオンにする",
  beforeEach: pushSetting("on"),
  play: async ({ canvasElement }) => {
    await expect(await pushSwitch(canvasElement)).toBeChecked();
    await expect(
      within(canvasElement).queryByText(/届けます|通知を許可|使えます/),
    ).toBeNull();
  },
};

const helpTexts = {
  denied: "ブラウザのサイト設定で、このサイトの通知を許可すると使えます。",
  unsupported:
    "iPhone・iPadでは、このサイトをホーム画面に追加して開くと使えます。",
};

export const PushSettingDenied: Story = {
  name: "pushSetting-s3: ブラウザで通知をブロックしているときは、スイッチの代わりに「ブロック中」を表示する",
  beforeEach: pushSetting("denied"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("switch")).toBeNull();
    await expect(
      await canvas.findByRole("button", { name: "ブロック中" }),
    ).toBeVisible();
  },
};

export const PushSettingHelpDenied: Story = {
  name: "pushSetting-s10: 「ブロック中」を押すと、ブラウザのサイト設定で通知を許可するよう吹き出しで案内する",
  beforeEach: pushSetting("denied"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const help = await canvas.findByText(helpTexts.denied);
    await expect(help).not.toBeVisible();

    await userEvent.click(
      await canvas.findByRole("button", { name: "ブロック中" }),
    );
    await expect(help).toBeVisible();
  },
};

export const PushSettingUnsupported: Story = {
  name: "pushSetting-s4: ブラウザがプッシュ通知に対応していないときは、スイッチの代わりに「非対応」を表示する",
  beforeEach: pushSetting("unsupported"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("switch")).toBeNull();
    await expect(
      await canvas.findByRole("button", { name: "非対応" }),
    ).toBeVisible();
  },
};

export const PushSettingHelpUnsupported: Story = {
  name: "pushSetting-s11: 「非対応」を押すと、iPhone・iPadではホーム画面に追加して開くと使えることを吹き出しで案内する",
  beforeEach: pushSetting("unsupported"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const help = await canvas.findByText(helpTexts.unsupported);
    await expect(help).not.toBeVisible();

    await userEvent.click(
      await canvas.findByRole("button", { name: "非対応" }),
    );
    await expect(help).toBeVisible();
  },
};

const pendingPermission = () => {
  const original = Notification.requestPermission.bind(Notification);
  return {
    mock: (result?: NotificationPermission) => {
      Notification.requestPermission = () =>
        result ? Promise.resolve(result) : new Promise(() => {});
    },
    restore: () => {
      Notification.requestPermission = original;
    },
  };
};

export const PushSettingDismissed: Story = {
  name: "pushSetting-s6: 通知の許可ダイアログが選ばれずに閉じたときは、スイッチをオフのままにする",
  beforeEach: () => {
    pushSetting("off")();
    const permission = pendingPermission();
    permission.mock("default");
    return permission.restore;
  },
  play: async ({ canvasElement }) => {
    const toggle = await pushSwitch(canvasElement);

    await userEvent.click(toggle);

    await waitFor(() => expect(toggle).toBeEnabled());
    await expect(toggle).not.toBeChecked();
    await expect(canvasElement.querySelector("[popover]")).toBeNull();
  },
};

export const PushSettingUnavailable: Story = {
  name: "pushSetting-s7: サーバーにVAPID鍵がないときは、「通知」の欄を表示しない",
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole("heading", { name: "アカウント" });

    await waitFor(() =>
      expect(
        within(canvasElement).queryByRole("heading", { name: "通知" }),
      ).toBeNull(),
    );
  },
};
