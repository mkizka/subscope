import type { IFollowWriter } from "@/app/server/application/interfaces/follow-writer";

export const toggleFollowUseCaseFactory = ({
  followWriter,
}: {
  followWriter: IFollowWriter;
}) => ({
  async execute(
    did: string,
    params: { did: `did:${string}:${string}`; followUri?: string },
  ): Promise<{ uri: string | null }> {
    if (params.followUri) {
      await followWriter.delete(did, params.followUri);
      return { uri: null };
    }
    return { uri: await followWriter.create(did, params.did) };
  },
});
