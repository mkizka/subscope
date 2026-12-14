export type ReactionType = "like" | "repost";

export interface IReactionWriter {
  create: (
    did: string,
    params: { type: ReactionType; subject: { uri: string; cid: string } },
  ) => Promise<string>;
  delete: (
    did: string,
    params: { type: ReactionType; uri: string },
  ) => Promise<void>;
}
