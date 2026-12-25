import type { DatabaseClient } from "@repo/common/interface";

import { account, type Actor, member } from "./account.js";
import { createSeedContext } from "./context.js";
import { follow } from "./follow.js";
import { generator } from "./generator.js";
import { like } from "./like.js";
import { list } from "./list.js";
import { listItem } from "./list-item.js";
import { post, quote, reply, type ReplyParent } from "./post.js";
import { profile } from "./profile.js";
import type { StrongRef } from "./record.js";
import { repost } from "./repost.js";

export const createSeed = (db: DatabaseClient) => {
  const ctx = createSeedContext(db);

  const withActions = (actor: Actor) => {
    const actorCtx = { ...ctx, actor };
    return {
      ...actor,
      follow: (subject: Actor) => follow(actorCtx, subject),
      generator: (displayName: string) => generator(actorCtx, displayName),
      list: (name: string) => list(actorCtx, name),
      listItem: (list: { uri: string }, subject: Actor) =>
        listItem(actorCtx, { list, subject }),
      like: (subject: StrongRef) => like(actorCtx, subject),
      post: (text: string, options?: { createdAt?: Date }) =>
        post(actorCtx, { text, ...options }),
      quote: (subject: StrongRef, text: string) =>
        quote(actorCtx, { subject, text }),
      profile: (values: { displayName: string }) => profile(actorCtx, values),
      reply: (parent: ReplyParent, text: string) =>
        reply(actorCtx, { parent, text }),
      repost: (subject: StrongRef) => repost(actorCtx, subject),
    };
  };

  return {
    account: async (name: string) => withActions(await account(ctx, name)),
    member: async (name: string) => withActions(await member(ctx, name)),
  };
};
