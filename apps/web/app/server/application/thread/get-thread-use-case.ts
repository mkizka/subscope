import type { AtUriString } from "@atproto/syntax";

import type { IThreadFetcher } from "@/app/server/application/interfaces/thread-fetcher";

export const getReactorsUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}) => ({
  execute: (
    did: string,
    params: Parameters<IThreadFetcher["findReactors"]>[1],
  ) => threadFetcher.findReactors(did, params),
});

export const getQuotesUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}) => ({
  execute: (did: string, params: Parameters<IThreadFetcher["findQuotes"]>[1]) =>
    threadFetcher.findQuotes(did, params),
});

export const getThreadUseCaseFactory = ({
  threadFetcher,
}: {
  threadFetcher: IThreadFetcher;
}) => ({
  execute: (did: string, uri: AtUriString) =>
    threadFetcher.findThread(did, uri),
});
