import { setTimeout } from "node:timers/promises";

import { AtUri } from "@atproto/syntax";

import type { IPostFetcher } from "@/app/server/application/interfaces/post-fetcher";
import type { IPostWriter } from "@/app/server/application/interfaces/post-writer";

export interface IDeletePostUseCase {
  execute: (did: string, uri: string) => Promise<void>;
}

export const deletePostUseCaseFactory = ({
  postWriter,
  postFetcher,
}: {
  postWriter: IPostWriter;
  postFetcher: IPostFetcher;
}): IDeletePostUseCase => ({
  async execute(did, uri) {
    if (new AtUri(uri).host !== did) {
      throw new Error("Cannot delete another user's post");
    }
    await postWriter.delete(did, uri);
    for (let i = 0; i < 5; i++) {
      if (i > 0) await setTimeout(1000);
      const exists = await postFetcher.exists(did, uri);
      if (!exists) break;
    }
  },
});
