import type { IReactionWriter } from "@/app/server/application/interfaces/reaction-writer";

export interface IToggleReactionUseCase {
  execute: (
    did: string,
    params: {
      type: "like" | "repost";
      uri: string;
      cid: string;
      recordUri?: string;
    },
  ) => Promise<{ uri: string | null }>;
}

export const toggleReactionUseCaseFactory = ({
  reactionWriter,
}: {
  reactionWriter: IReactionWriter;
}): IToggleReactionUseCase => ({
  async execute(did, { type, uri, cid, recordUri }) {
    if (recordUri) {
      await reactionWriter.delete(did, { type, uri: recordUri });
      return { uri: null };
    }
    return {
      uri: await reactionWriter.create(did, {
        type,
        subject: { uri, cid },
      }),
    };
  },
});
