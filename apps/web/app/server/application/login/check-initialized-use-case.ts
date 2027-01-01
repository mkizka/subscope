import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export const checkInitializedUseCaseFactory = ({
  subscopeFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
}) => ({
  execute: () => subscopeFetcher.isInitialized(),
});
