import { expect, test as base } from "@playwright/test";

import { login } from "../../helpers/login";
import {
  createRecord,
  follow,
  putRecord,
  registerAccount,
  resolveHandle,
} from "../../helpers/pds";
import { openDevice } from "../../helpers/push";

type Device = Awaited<ReturnType<typeof openDevice>>;

const test = base.extend<{ newDevice: () => Promise<Device> }>({
  newDevice: async ({ browser }, use, testInfo) => {
    const { baseURL, storageState } = testInfo.project.use;
    const devices: Device[] = [];
    await use(async () => {
      const device = await openDevice(browser, {
        baseURL: baseURL ?? "",
        storageState: typeof storageState === "string" ? storageState : "",
      });
      devices.push(device);
      return device;
    });
    for (const { context, receiver } of devices) {
      await context.close();
      receiver.close();
    }
  },
});

const turnOn = async ({ page }: Device) => {
  await page.goto("/settings");
  await page.getByRole("switch", { name: "プッシュ通知" }).click();
  await expect(
    page.getByRole("switch", { name: "プッシュ通知" }),
  ).toBeChecked();
};

const likePost = async (handle: string, text: string) => {
  const createdAt = new Date().toISOString();
  const post = await createRecord(handle, {
    $type: "app.bsky.feed.post",
    text,
    createdAt,
  });
  await expect(async () => {
    const response = await fetch(
      `http://localhost:3001/xrpc/app.bsky.feed.getPosts?uris=${encodeURIComponent(post.uri)}`,
    );
    expect(await response.json()).toMatchObject({ posts: [{ uri: post.uri }] });
  }).toPass();
  await putRecord("bob.test", {
    collection: "app.bsky.actor.profile",
    rkey: "self",
    record: {
      displayName: "Bob",
    },
  });
  await follow(handle, "bob.test");
  await createRecord("bob.test", {
    $type: "app.bsky.feed.like",
    subject: { uri: post.uri, cid: post.cid },
    createdAt,
  });
};

const registerHeidi = async (adminDevice: Device) => {
  const response = await adminDevice.page.request.post(
    "/admin/api/invite-codes",
  );
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const { code } = (await response.json()) as { code: string };
  await registerAccount("heidi.test", code);
};

const loginAsHeidi = async ({ context, page }: Device) => {
  await context.clearCookies();
  await login(page, { handle: "heidi.test" });
};

test.describe("プッシュ通知", () => {
  test("pushSetting-e1: スイッチをオンにすると、通知が届いたときにこの端末へプッシュ通知を送る", async ({
    newDevice,
  }) => {
    const device = await newDevice();
    await turnOn(device);
    const text = `pushSetting-e1: ${new Date().toISOString()}`;

    await likePost("alice.test", text);

    await expect
      .poll(() => device.receiver.requests.map((push) => push.json()), {
        timeout: 30_000,
      })
      .toMatchObject([{ title: "Bobさんがいいねしました", body: text }]);
  });

  test("pushSetting-e2: スイッチをオフにすると、この端末へプッシュ通知を送らない", async ({
    newDevice,
  }) => {
    const turnedOff = await newDevice();
    const other = await newDevice();
    await turnOn(turnedOff);
    await turnOn(other);
    await turnedOff.page.getByRole("switch", { name: "プッシュ通知" }).click();
    await expect(
      turnedOff.page.getByRole("switch", { name: "プッシュ通知" }),
    ).not.toBeChecked();

    await likePost("alice.test", `pushSetting-e2: ${new Date().toISOString()}`);

    await expect
      .poll(() => other.receiver.requests.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
    expect(turnedOff.receiver.requests).toEqual([]);
  });

  test("pushSetting-e3: ログアウトすると、この端末へプッシュ通知を送らない", async ({
    newDevice,
  }) => {
    const loggedOut = await newDevice();
    const other = await newDevice();
    await turnOn(loggedOut);
    await turnOn(other);
    await loggedOut.page.goto("/settings");
    await loggedOut.page.getByRole("button", { name: "ログアウト" }).click();
    await loggedOut.page
      .getByRole("dialog")
      .getByRole("button", { name: "ログアウト" })
      .click();
    await expect(loggedOut.page).toHaveURL("/login");

    await likePost("alice.test", `pushSetting-e3: ${new Date().toISOString()}`);

    await expect
      .poll(() => other.receiver.requests.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
    expect(loggedOut.receiver.requests).toEqual([]);
  });

  test("pushSetting-e4: サーバーから購読を消せなくても、ブラウザの購読は解除する", async ({
    newDevice,
  }) => {
    const device = await newDevice();
    await turnOn(device);
    await device.page.route("**/api/push-subscription", (route) =>
      route.request().method() === "DELETE" ? route.abort() : route.continue(),
    );

    await device.page.getByRole("switch", { name: "プッシュ通知" }).click();

    await expect(
      device.page.getByRole("switch", { name: "プッシュ通知" }),
    ).not.toBeChecked();
  });

  test("pushSetting-e5: 通知ページの案内の「オンにする」を押すと、プッシュ通知を受け取るようにして、案内を「プッシュ通知をオンにしました」に変える", async ({
    newDevice,
  }) => {
    const { page } = await newDevice();
    await page.goto("/notifications");

    await page.getByRole("button", { name: "オンにする" }).click();

    await expect(page.getByText("プッシュ通知をオンにしました")).toBeVisible();
    await expect(page.getByRole("button", { name: "オンにする" })).toBeHidden();
    await page.goto("/settings");
    await expect(
      page.getByRole("switch", { name: "プッシュ通知" }),
    ).toBeChecked();
  });

  test("pushSetting-e6: サーバー登録を解除すると、登録し直しても、以前オンにした端末へプッシュ通知を送らない", async ({
    newDevice,
  }) => {
    const admin = await newDevice();
    const before = await newDevice();
    const after = await newDevice();
    await registerHeidi(admin);
    await loginAsHeidi(before);
    await turnOn(before);
    const leaving = await newDevice();
    await loginAsHeidi(leaving);
    await leaving.page.goto("/settings");
    await leaving.page.getByRole("button", { name: "登録を解除" }).click();
    await leaving.page
      .getByRole("dialog")
      .getByRole("button", { name: "サーバー登録を解除" })
      .click();
    await expect(leaving.page).toHaveURL("/login");

    await registerHeidi(admin);
    await loginAsHeidi(after);
    await turnOn(after);

    await likePost("heidi.test", `pushSetting-e6: ${new Date().toISOString()}`);

    await expect
      .poll(() => after.receiver.requests.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
    expect(before.receiver.requests).toEqual([]);
  });

  test("pushSetting-e7: 管理者がメンバーから外したアカウントには、登録し直しても、以前オンにした端末へプッシュ通知を送らない", async ({
    newDevice,
  }) => {
    const admin = await newDevice();
    const before = await newDevice();
    const after = await newDevice();
    await registerHeidi(admin);
    await loginAsHeidi(before);
    await turnOn(before);
    const response = await admin.page.request.delete(
      "/admin/api/server-members",
      { data: { did: await resolveHandle("heidi.test") } },
    );
    expect(response.ok()).toBe(true);

    await registerHeidi(admin);
    await loginAsHeidi(after);
    await turnOn(after);

    await likePost("heidi.test", `pushSetting-e7: ${new Date().toISOString()}`);

    await expect
      .poll(() => after.receiver.requests.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
    expect(before.receiver.requests).toEqual([]);
  });
});
