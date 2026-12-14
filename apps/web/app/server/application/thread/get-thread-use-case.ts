import type { AtUriString } from "@atproto/syntax";

import type { IThreadFetcher } from "@/app/server/application/interfaces/thread-fetcher";

export interface IGetThreadUseCase {
  execute: (
    did: string,
    uri: AtUriString,
  ) => ReturnType<IThreadFetcher["findThread"]>;
}

export interface IGetReactorsUseCase {
  execute: IThreadFetcher["findReactors"];
}

export const getReactorsUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}): IGetReactorsUseCase => ({
  execute: (did, params) => threadFetcher.findReactors(did, params),
});

export interface IGetQuotesUseCase {
  execute: IThreadFetcher["findQuotes"];
}

export const getQuotesUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}): IGetQuotesUseCase => ({
  execute: (did, params) => threadFetcher.findQuotes(did, params),
});

export const getThreadUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}): IGetThreadUseCase => ({
  execute: (did, uri) => threadFetcher.findThread(did, uri),
});
