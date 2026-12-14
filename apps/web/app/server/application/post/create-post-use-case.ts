import { setTimeout } from "node:timers/promises";

import type { NewPost } from "@/app/server/application/dto/new-post";
import type { IPostFetcher } from "@/app/server/application/interfaces/post-fetcher";
import type { IPostWriter } from "@/app/server/application/interfaces/post-writer";

export interface ICreatePostUseCase {
  execute: (did: string, post: NewPost) => Promise<string>;
}

export const createPostUseCaseFactory = ({
  postWriter,
  postFetcher,
}: {
  postWriter: IPostWriter;
  postFetcher: IPostFetcher;
}): ICreatePostUseCase => ({
  async execute(did, post) {
    const uri = await postWriter.create(did, post);
    for (let i = 0; i < 5; i++) {
      if (i > 0) await setTimeout(1000);
      const exists = await postFetcher.exists(did, uri);
      if (exists) break;
    }
    return uri;
  },
});
