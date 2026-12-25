import type { DatabaseClient } from "@repo/common/interface";

import { account, type Actor, member } from "./account.js";
import { createSeedContext } from "./context.js";
import { follow } from "./follow.js";
import { like } from "./like.js";
import { link } from "./link.js";
import { post, reply, type ReplyParent } from "./post.js";
import { profile, type ProfileValues } from "./profile.js";
import type { StrongRef } from "./record.js";
import { repost } from "./repost.js";

export const createSeed = (db: DatabaseClient) => {
  const ctx = createSeedContext(db);

  const withActions = (actor: Actor) => {
    const actorCtx = { ...ctx, actor };
    return {
      ...actor,
      follow: (subject: Actor) => follow(actorCtx, subject),
      like: (subject: StrongRef) => like(actorCtx, subject),
      link: (url: string) => link(actorCtx, url),
      post: (text: string, options?: { createdAt?: Date }) =>
        post(actorCtx, { text, ...options }),
      profile: (values: ProfileValues) => profile(actorCtx, values),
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
