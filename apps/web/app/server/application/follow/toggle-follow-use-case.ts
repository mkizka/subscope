import type { IFollowWriter } from "@/app/server/application/interfaces/follow-writer";

export interface IToggleFollowUseCase {
  execute: (
    did: string,
    params: { did: `did:${string}:${string}`; followUri?: string },
  ) => Promise<{ uri: string | null }>;
}

export const toggleFollowUseCaseFactory = ({
  followWriter,
}: {
  followWriter: IFollowWriter;
}): IToggleFollowUseCase => ({
  async execute(did, params) {
    if (params.followUri) {
      await followWriter.delete(did, params.followUri);
      return { uri: null };
    }
    return { uri: await followWriter.create(did, params.did) };
  },
});
