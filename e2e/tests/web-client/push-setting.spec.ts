import { expect, test as base } from "@playwright/test";

import { createRecord, follow, putRecord } from "../../helpers/pds";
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

const likeAlicePost = async (text: string) => {
  const createdAt = new Date().toISOString();
  const post = await createRecord("alice.test", {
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
  await follow("alice.test", "bob.test");
  await createRecord("bob.test", {
    $type: "app.bsky.feed.like",
    subject: { uri: post.uri, cid: post.cid },
    createdAt,
  });
};

test.describe("プッシュ通知", () => {
  test("pushSetting-e1: スイッチをオンにすると、通知が届いたときにこの端末へプッシュ通知を送る", async ({
    newDevice,
  }) => {
    const device = await newDevice();
    await turnOn(device);
    const text = `pushSetting-e1: ${new Date().toISOString()}`;

    await likeAlicePost(text);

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

    await likeAlicePost(`pushSetting-e2: ${new Date().toISOString()}`);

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

    await likeAlicePost(`pushSetting-e3: ${new Date().toISOString()}`);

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
});
