import { describe, expect, test } from "vitest";

import type { Notification } from "../notification.js";
import { NotificationPolicy } from "./notification-policy.js";

const author = "did:plc:author";
const member = "did:plc:member";
const otherMember = "did:plc:othermember";
const nonMember = "did:plc:nonmember";
const memberDids = [author, member, otherMember];

const receivedAt = new Date("2026-01-10T00:00:00.000Z");
const twoDaysBefore = new Date("2026-01-08T00:00:00.000Z");
const overTwoDaysBefore = new Date("2026-01-07T23:59:59.999Z");

const notification = (params: Partial<Notification> = {}): Notification => ({
  recordUri: `at://${author}/app.bsky.feed.post/1`,
  recipientDid: member,
  authorDid: author,
  reason: "reply",
  reasonSubject: null,
  sortAt: receivedAt,
  ...params,
});

describe("NotificationPolicy", () => {
  const notificationPolicy = new NotificationPolicy();

  test.each(
    [
      { recipient: "メンバー", recipientDid: member, isDeliverable: true },
      {
        recipient: "メンバー以外",
        recipientDid: nonMember,
        isDeliverable: false,
      },
      { recipient: "メンバー本人", recipientDid: author, isDeliverable: false },
    ].flatMap(({ recipient, recipientDid, isDeliverable }) => [
      {
        recipient,
        recipientDid,
        age: "ちょうど2日前",
        sortAt: twoDaysBefore,
        result: isDeliverable ? "通知する" : "通知しない",
        isDeliverable,
      },
      {
        recipient,
        recipientDid,
        age: "2日より前",
        sortAt: overTwoDaysBefore,
        result: "通知しない",
        isDeliverable: false,
      },
    ]),
  )(
    "宛先が$recipientで、受け取った時刻の$ageに作られた場合、$result",
    ({ recipientDid, sortAt, isDeliverable }) => {
      // arrange
      const candidate = notification({ recipientDid, sortAt });

      // act
      const deliverable = notificationPolicy.selectDeliverable({
        receivedAt,
        candidates: [candidate],
        memberDids,
      });

      // assert
      expect(deliverable).toEqual(isDeliverable ? [candidate] : []);
    },
  );

  test("メンバー以外が自分自身に操作した場合、通知しない", () => {
    // act
    const deliverable = notificationPolicy.selectDeliverable({
      receivedAt,
      candidates: [
        notification({ authorDid: nonMember, recipientDid: nonMember }),
      ],
      memberDids,
    });

    // assert
    expect(deliverable).toEqual([]);
  });

  test("同じ相手への候補が複数ある場合、相手ごとに先頭の1件だけを通知する", () => {
    // arrange
    const mention = notification({ reason: "mention" });
    const quote = notification({ reason: "quote" });
    const otherReply = notification({ recipientDid: otherMember });
    const reply = notification({ reason: "reply" });

    // act
    const deliverable = notificationPolicy.selectDeliverable({
      receivedAt,
      candidates: [mention, quote, otherReply, reply],
      memberDids,
    });

    // assert
    expect(deliverable).toEqual([mention, otherReply]);
  });

  test("候補がない場合、何も通知しない", () => {
    // act
    const deliverable = notificationPolicy.selectDeliverable({
      receivedAt,
      candidates: [],
      memberDids,
    });

    // assert
    expect(deliverable).toEqual([]);
  });
});
