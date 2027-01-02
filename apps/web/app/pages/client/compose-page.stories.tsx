import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, within } from "storybook/test";

import { queryClient } from "@/.storybook/query-client";
import type { TimelinePost } from "@/app/features/timeline/timeline-feed";

import { ComposePage } from "./compose-page";

const target: TimelinePost = {
  uri: "at://did:plc:alice/app.bsky.feed.post/1",
  cid: "bafyexample",
  authorDisplayName: "Alice",
  authorHandle: "alice.bsky.social",
  text: "こんにちは！今日はいい天気ですね。",
  indexedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
};

const replyPath = `/compose?${new URLSearchParams({ reply: target.uri })}`;
const quotePath = `/compose?${new URLSearchParams({ quote: target.uri })}`;

const meta = {
  beforeEach: () => {
    queryClient.setQueryData(["compose-target", target.uri], target);
  },
  component: ComposePage,
  parameters: {
    layout: "fullscreen",
    path: "/compose",
  },
} satisfies Meta<typeof ComposePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
};

export const Reply: Story = {
  parameters: { path: replyPath },
};

export const Quote: Story = {
  parameters: { path: quotePath },
};

export const TargetLoading: Story = {
  parameters: { path: replyPath },
  beforeEach: () => {
    queryClient.removeQueries({ queryKey: ["compose-target"] });
    const spy = spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
    return () => spy.mockRestore();
  },
};

const main = (canvasElement: HTMLElement) =>
  within(within(canvasElement).getByRole("main"));

const png = (name: string) =>
  new File(
    [
      Uint8Array.from(
        atob(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        ),
        (c) => c.charCodeAt(0),
      ),
    ],
    name,
    { type: "image/png" },
  );

const addImages = async (canvasElement: HTMLElement, count: number) => {
  const page = main(canvasElement);
  await userEvent.upload(
    page.getByLabelText("画像を追加"),
    Array.from({ length: count }, (_, i) => png(`${i + 1}.png`)),
  );
};

const writeAlt = async (
  canvasElement: HTMLElement,
  { n, alt }: { n: number; alt: string },
) => {
  const page = main(canvasElement);
  await userEvent.click(
    page.getByRole("button", { name: `画像${n}のALTを編集` }),
  );
  const altDialog = within(
    await page.findByRole("dialog", { name: "ALTを追加" }),
  );
  await userEvent.type(altDialog.getByRole("textbox", { name: "ALT" }), alt);
  await userEvent.click(altDialog.getByRole("button", { name: "完了" }));
};

export const PostFormTextLimit: Story = {
  name: "postForm-s1: 300字を超えると投稿できない",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    const textbox = page.getByRole("textbox", { name: "投稿内容" });
    const submit = page.getByRole("button", { name: /^投稿$/ });

    await userEvent.click(textbox);
    await userEvent.paste("あ".repeat(300));
    await expect(submit).toBeEnabled();
    await userEvent.type(textbox, "あ");
    await expect(submit).toBeDisabled();
  },
};

export const PostFormUrlLength: Story = {
  name: "postForm-s15: 本文の字数は、URLを短く縮めた長さで数える",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.click(page.getByRole("textbox", { name: "投稿内容" }));
    await userEvent.paste(`(https://example.com/${"a".repeat(400)}).`);
    await expect(page.getByText("30/300")).toBeVisible();
    await expect(page.getByRole("button", { name: /^投稿$/ })).toBeEnabled();
  },
};

export const PostFormTrailingSpaceLength: Story = {
  name: "postForm-s16: 本文の字数に、末尾の空白と改行を含めない",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.click(page.getByRole("textbox", { name: "投稿内容" }));
    await userEvent.paste(`${"a".repeat(300)} \n\n`);
    await expect(page.getByText("300/300")).toBeVisible();
    await expect(page.getByRole("button", { name: /^投稿$/ })).toBeEnabled();
  },
};

export const PostFormImageLimit: Story = {
  name: "postForm-s2: 画像は4枚まで添付できる",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await addImages(canvasElement, 4);

    await expect(
      page.getAllByRole("button", { name: /のALTを編集$/ }),
    ).toHaveLength(4);
    await expect(page.getByLabelText("画像を追加")).toBeDisabled();
  },
};

export const PostFormAuthor: Story = {
  name: "postForm-s3: 入力欄に自分のアイコン・名前・ハンドルを添える",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await expect(page.getByText("@alice.bsky.social")).toBeVisible();
  },
};

export const PostFormReply: Story = {
  name: "postForm-s4: 返信では、返信先の投稿を上に表示し、投稿ボタンを「返信」にする",
  parameters: { path: replyPath },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    const target = page.getByRole("article", { name: "返信先" });

    await expect(target).toHaveTextContent("Alice");
    await expect(target).toHaveTextContent("@alice.bsky.social");
    await expect(target).toHaveTextContent(
      "こんにちは！今日はいい天気ですね。",
    );
    await expect(page.getByRole("button", { name: /^返信$/ })).toBeVisible();
  },
};

export const PostFormQuote: Story = {
  name: "postForm-s5: 引用では、引用先の投稿を入力欄の下に枠で囲んで表示する",
  parameters: { path: quotePath },
  play: async ({ canvasElement }) => {
    const quote = within(canvasElement).getByRole("blockquote");

    await expect(quote).toHaveTextContent("Alice");
    await expect(quote).toHaveTextContent("こんにちは！今日はいい天気ですね。");
  },
};

export const PostFormReplyRules: Story = {
  name: "postForm-s6: 返信できる人は、入力欄の下の今の設定を示すボタンから選ぶ",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await expect(page.queryByRole("radio", { name: "返信不可" })).toBeNull();
    await userEvent.click(
      page.getByRole("button", { name: "誰でも返信できます" }),
    );
    await userEvent.click(page.getByRole("radio", { name: "返信不可" }));
    await expect(page.getByRole("button", { name: "返信不可" })).toBeVisible();
  },
};

export const PostFormReplyHidesRules: Story = {
  name: "postForm-s7: 返信では、返信できる人の設定を表示しない",
  parameters: { path: replyPath },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await expect(page.getByRole("button", { name: /^返信$/ })).toBeVisible();
    await expect(
      page.queryByRole("button", { name: "誰でも返信できます" }),
    ).toBeNull();
  },
};

export const PostFormAltBadge: Story = {
  name: "postForm-s9: 画像に「+ ALT」(入力済みなら「ALT」)のバッジを重ね、押すとALTを入力するダイアログを開く",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await addImages(canvasElement, 2);
    const badge = (n: number) =>
      page.getByRole("button", { name: `画像${n}のALTを編集` });
    await expect(badge(1)).toHaveTextContent("+ ALT");

    await writeAlt(canvasElement, { n: 1, alt: "postForm-s9" });

    await expect(badge(1)).toHaveTextContent(/^ALT$/);
    await expect(badge(2)).toHaveTextContent("+ ALT");
    await userEvent.click(badge(1));
    await expect(
      page
        .getByRole("dialog", { name: "ALTを追加" })
        .querySelector("textarea, input"),
    ).toHaveValue("postForm-s9");
  },
};

export const PostFormAltLimit: Story = {
  name: "postForm-s10: ALTは2000字を超えると保存できない",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await addImages(canvasElement, 1);
    await userEvent.click(
      page.getByRole("button", { name: "画像1のALTを編集" }),
    );
    const altDialog = within(
      await page.findByRole("dialog", { name: "ALTを追加" }),
    );
    const textbox = altDialog.getByRole("textbox", { name: "ALT" });
    const done = altDialog.getByRole("button", { name: "完了" });

    await userEvent.click(textbox);
    await userEvent.paste("あ".repeat(2000));
    await expect(done).toBeEnabled();
    await userEvent.type(textbox, "あ");
    await expect(done).toBeDisabled();
  },
};

export const PostFormMentionLoading: Story = {
  name: "postForm-s11: @に続く入力の候補を読み込み終えるまで、候補の場所にスピナーを表示する",
  beforeEach: () => {
    const spy = spyOn(window, "fetch").mockReturnValue(new Promise(() => {}));
    return () => spy.mockRestore();
  },
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);

    await userEvent.type(
      page.getByRole("textbox", { name: "投稿内容" }),
      "@al",
    );

    await expect(
      page.getByRole("status", { name: "候補を読み込み中" }),
    ).toBeVisible();
  },
};

export const PostFormMobileTabs: Story = {
  name: "postForm-s12: モバイルでは、下のタブを表示しない",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("navigation", { name: "タブバー" }),
    ).toBeNull();
  },
};

export const PostFormTextHeight: Story = {
  name: "postForm-s13: 長い本文は、入力欄の中でスクロールさせずにすべて表示する",
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const textbox = main(canvasElement).getByRole("textbox", {
      name: "投稿内容",
    });

    await userEvent.click(textbox);
    await userEvent.paste("あ".repeat(300));

    await expect(textbox.scrollHeight).toBe(textbox.clientHeight);
  },
};

export const PostFormBrokenImage: Story = {
  name: "postForm-s14: 読み込めない画像があると投稿せず、エラーを表示する",
  play: async ({ canvasElement }) => {
    const page = main(canvasElement);
    await userEvent.upload(
      page.getByLabelText("画像を追加"),
      new File(["broken"], "broken.png", { type: "image/png" }),
    );

    await userEvent.click(page.getByRole("button", { name: /^投稿$/ }));

    await expect(
      await page.findByText("読み込めない画像があります"),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^投稿$/ })).toBeEnabled();
  },
};
