import { fakeCid } from "@repo/common-dev/fake";
import { describe, expect, test } from "vitest";

import { Post } from "./post.js";
import { recordFactory } from "./record.factory.js";

const refOf = (did: string) => ({
  uri: `at://${did}/app.bsky.feed.post/1`,
  cid: fakeCid(),
});
const parent = refOf("did:plc:parent");
const root = refOf("did:plc:root");
const embedRecord = {
  $type: "app.bsky.embed.record",
  record: refOf("did:plc:quoted"),
};

describe("Post", () => {
  describe("addresseeDids", () => {
    test.each([
      { name: "誰も名指ししない投稿", json: {}, expected: [] },
      {
        name: "返信",
        json: { reply: { parent, root } },
        expected: ["did:plc:parent", "did:plc:root"],
      },
      {
        name: "引用",
        json: { embed: embedRecord },
        expected: ["did:plc:quoted"],
      },
      {
        name: "メディア付きの引用",
        json: {
          embed: {
            $type: "app.bsky.embed.recordWithMedia",
            record: embedRecord,
            media: { $type: "app.bsky.embed.images", images: [] },
          },
        },
        expected: ["did:plc:quoted"],
      },
      {
        name: "メンション",
        json: {
          facets: [
            {
              index: { byteStart: 0, byteEnd: 1 },
              features: [
                {
                  $type: "app.bsky.richtext.facet#mention",
                  did: "did:plc:mentioned",
                },
              ],
            },
          ],
        },
        expected: ["did:plc:mentioned"],
      },
    ])("$nameの場合、名指しの相手は$expected", ({ json, expected }) => {
      // arrange
      const post = Post.fromRecord(
        recordFactory({
          json: {
            $type: "app.bsky.feed.post",
            text: "@",
            createdAt: new Date().toISOString(),
            ...json,
          },
        }),
      );

      // act
      const dids = post.addresseeDids;

      // assert
      expect(dids).toEqual(expected);
    });
  });
});
