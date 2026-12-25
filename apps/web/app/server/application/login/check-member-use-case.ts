import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export const checkMemberUseCaseFactory = ({
  subscopeFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
}) => ({
  execute: (did: string) => subscopeFetcher.isMember(did),
});
