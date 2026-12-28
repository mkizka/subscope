import { expect, type Page, test } from "@playwright/test";

import { createRecord } from "../../helpers/pds";

const openTimeline = async (page: Page, text: string) => {
  for (const suffix of ["1つ目", "2つ目", "3つ目"]) {
    await createRecord("alice.test", {
      $type: "app.bsky.feed.post",
      text: `${text} ${suffix}`,
      createdAt: new Date().toISOString(),
    });
  }
  const post = page.getByRole("article").filter({ hasText: `${text} 1つ目` });
  await page.goto("/");
  await expect(async () => {
    await page.reload();
    await expect(post).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.waitForFunction(() => "__TANSTACK_QUERY_CLIENT__" in window);
  await post
    .getByRole("link", { name: "スレッドを開く" })
    .click({ trial: true, scroll: "none" });
  return post;
};

const holdMove = async (
  page: Page,
  move: { name: string; progress: number },
) => {
  const held = await page.waitForFunction(({ name, progress }) => {
    const animation = document
      .getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === name);
    const effect = animation?.effect;
    if (!(effect instanceof KeyframeEffect) || !effect.target) return;
    const duration = Number(effect.getComputedTiming().duration);
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = duration * progress;
    }
    const style = getComputedStyle(effect.target, effect.pseudoElement);
    const page = document.querySelector("[data-page]");
    const top =
      (page?.getBoundingClientRect().top ?? 0) +
      new DOMMatrix(style.transform).f +
      parseFloat(style.clipPath.replace("inset(", ""));
    return { top };
  }, move);
  const { top } = (await held.jsonValue()) ?? { top: NaN };
  return top;
};

const releaseMove = (page: Page) =>
  page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.play();
  });

test.describe("画面の切り替え", () => {
  test("pageTransition-e1: 投稿を選ぶと、一覧の投稿の位置からスレッドの画面が広がる", async ({
    page,
  }) => {
    const post = await openTimeline(page, `pageTransition-e1: ${Date.now()}`);
    const row = await post.boundingBox();

    await post.getByRole("link", { name: "スレッドを開く" }).click();

    const top = await holdMove(page, { name: "grow", progress: 0 });
    expect(Math.abs(top - (row?.y ?? NaN))).toBeLessThan(2);
    await releaseMove(page);
    await expect(page.getByLabel("選んだ投稿")).toContainText(
      "pageTransition-e1:",
    );
  });

  test("pageTransition-e2: スレッドから戻ると、スレッドの画面が一覧の投稿の位置へ縮む", async ({
    page,
  }) => {
    const post = await openTimeline(page, `pageTransition-e2: ${Date.now()}`);
    const row = await post.boundingBox();
    await post.getByRole("link", { name: "スレッドを開く" }).click();
    await expect(page.getByLabel("選んだ投稿")).toContainText(
      "pageTransition-e2:",
    );

    await page.getByRole("button", { name: "戻る" }).click();

    const top = await holdMove(page, { name: "shrink", progress: 1 });
    expect(Math.abs(top - (row?.y ?? NaN))).toBeLessThan(2);
    await releaseMove(page);
    await expect(post).toBeInViewport();
  });

  test("pageTransition-e3: 動きを減らす設定のブラウザでは、画面を動かさずに切り替える", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const post = await openTimeline(page, `pageTransition-e3: ${Date.now()}`);
    const moves = await page.evaluateHandle(() => {
      const names = new Set<string>();
      const collect = () => {
        for (const animation of document.getAnimations()) {
          if (animation instanceof CSSAnimation) {
            names.add(animation.animationName);
          }
        }
        requestAnimationFrame(collect);
      };
      collect();
      return names;
    });

    await post.getByRole("link", { name: "スレッドを開く" }).click();
    await expect(page.getByLabel("選んだ投稿")).toBeVisible();
    await page.getByRole("button", { name: "戻る" }).click();
    await expect(post).toBeInViewport();

    expect(await moves.evaluate((names) => [...names])).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^(grow|shrink)$/)]),
    );
  });

  test("pageTransition-e4: 端からのスワイプで一度表示した画面に戻ると、動かさずにすぐ切り替える", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", {
        get: () => true,
      });
    });
    const post = await openTimeline(page, `pageTransition-e4: ${Date.now()}`);
    await post.getByRole("link", { name: "スレッドを開く" }).click();
    await expect(page.getByLabel("選んだ投稿")).toContainText(
      "pageTransition-e4:",
    );
    await page.waitForFunction(
      () =>
        !document
          .getAnimations()
          .some(
            ({ effect }) =>
              effect instanceof KeyframeEffect &&
              effect.pseudoElement?.startsWith("::view-transition"),
          ),
    );
    await page.route("**/*.data*", () => {});

    const nextFrame = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const startViewTransition =
            document.startViewTransition.bind(document);
          let transitioned = false;
          document.startViewTransition = (...args) => {
            transitioned = true;
            return startViewTransition(...args);
          };
          window.addEventListener("popstate", () => {
            requestAnimationFrame(() =>
              resolve({
                thread: !!document.querySelector("[data-focused-post-uri]"),
                transitioned,
              }),
            );
          });
          history.back();
        }),
    );

    expect(nextFrame).toEqual({ thread: false, transitioned: false });
    await expect(post).toBeInViewport();
  });
});
