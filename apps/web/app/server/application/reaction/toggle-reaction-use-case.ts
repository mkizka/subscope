import type { IReactionWriter } from "@/app/server/application/interfaces/reaction-writer";

export const toggleReactionUseCaseFactory = ({
  reactionWriter,
}: {
  reactionWriter: IReactionWriter;
}) => ({
  async execute(
    did: string,
    {
      type,
      uri,
      cid,
      recordUri,
    }: {
      type: "like" | "repost";
      uri: string;
      cid: string;
      recordUri?: string;
    },
  ): Promise<{ uri: string | null }> {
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
