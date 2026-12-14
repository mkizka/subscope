import { setTimeout } from "node:timers/promises";

import type { NewPost } from "@/app/server/application/dto/new-post";
import type { IPostCommand } from "@/app/server/application/interfaces/post-command";
import type { IPostFetcher } from "@/app/server/application/interfaces/post-fetcher";

export interface ICreatePostUseCase {
  execute: (did: string, post: NewPost) => Promise<string>;
}

export const createPostUseCaseFactory = ({
  postCommand,
  postFetcher,
}: {
  postCommand: IPostCommand;
  postFetcher: IPostFetcher;
}): ICreatePostUseCase => ({
  async execute(did, post) {
    const uri = await postCommand.create(did, post);
    for (let i = 0; i < 5; i++) {
      if (i > 0) await setTimeout(1000);
      const exists = await postFetcher.exists(did, uri);
      if (exists) break;
    }
    return uri;
  },
});
