import type { DatabaseClient } from "@repo/common/interface";

import { account, type Actor, member } from "./account.js";
import { createSeedContext } from "./context.js";
import { follow } from "./follow.js";
import { generator } from "./generator.js";
import { type InviteCode, inviteCode } from "./invite-code.js";
import { label, type LabelSubject } from "./label.js";
import { like } from "./like.js";
import { link } from "./link.js";
import { list, type ListPurpose } from "./list.js";
import { listItem } from "./list-item.js";
import { notification, type NotificationValues } from "./notification.js";
import {
  post,
  type PostOptions,
  quote,
  reply,
  type ReplyParent,
} from "./post.js";
import { postgate, type PostgateValues } from "./postgate.js";
import { profile, type ProfileValues } from "./profile.js";
import type { StrongRef } from "./record.js";
import { repost } from "./repost.js";
import { threadgate, type ThreadgateValues } from "./threadgate.js";

export const createSeed = (db: DatabaseClient) => {
  const ctx = createSeedContext(db);

  const withActions = (actor: Actor) => {
    const actorCtx = { ...ctx, actor };
    return {
      ...actor,
      follow: (subject: Actor) => follow(actorCtx, subject),
      generator: (displayName: string) => generator(actorCtx, displayName),
      label: (subject: LabelSubject, val: string) =>
        label(ctx, { subject, val, src: actor.did }),
      list: (name: string, options?: { purpose?: ListPurpose }) =>
        list(actorCtx, { name, ...options }),
      listItem: (list: StrongRef, subject: Actor) =>
        listItem(actorCtx, { list, subject }),
      like: (subject: StrongRef) => like(actorCtx, subject),
      link: (url: string) => link(actorCtx, url),
      post: (text: string, options?: PostOptions) =>
        post(actorCtx, { text, ...options }),
      postgate: (post: StrongRef, values: PostgateValues) =>
        postgate(actorCtx, { post, ...values }),
      quote: (subject: StrongRef, text: string) =>
        quote(actorCtx, { subject, text }),
      profile: (values: ProfileValues) => profile(actorCtx, values),
      reply: (parent: ReplyParent, text: string) =>
        reply(actorCtx, { parent, text }),
      repost: (subject: StrongRef) => repost(actorCtx, subject),
      threadgate: (post: StrongRef, values: ThreadgateValues) =>
        threadgate(actorCtx, { post, ...values }),
    };
  };

  return {
    account: async (name: string) => withActions(await account(ctx, { name })),
    member: async (name: string, options?: { inviteCode?: InviteCode }) =>
      withActions(await member(ctx, { name, ...options })),
    admin: async (name: string) =>
      withActions(await member(ctx, { name, isAdmin: true })),
    inviteCode: (code: string, options?: { usedAt?: Date; expiresAt?: Date }) =>
      inviteCode(ctx, { code, ...options }),
    label: (subject: LabelSubject, val: string) => label(ctx, { subject, val }),
    notification: (recipient: Actor, values: NotificationValues) =>
      notification(ctx, { recipient, ...values }),
  };
};
