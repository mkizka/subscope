import { account, type Actor, member } from "./account.js";
import { follow } from "./follow.js";
import { post, reply, type ReplyParent } from "./post.js";
import type { StrongRef } from "./record.js";
import { repost } from "./repost.js";

const withActions = (actor: Actor) => ({
  ...actor,
  follow: (subject: Actor) => follow(actor, subject),
  post: (text: string, options?: { createdAt?: Date }) =>
    post(actor, { text, ...options }),
  reply: (parent: ReplyParent, text: string) => reply(actor, { parent, text }),
  repost: (subject: StrongRef) => repost(actor, subject),
});

export const seed = {
  account: async (name: string) => withActions(await account(name)),
  member: async (name: string) => withActions(await member(name)),
};
