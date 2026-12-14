import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export interface ICheckMemberUseCase {
  execute: (did: string) => Promise<boolean>;
}

export const checkMemberUseCaseFactory = ({
  subscopeFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
}): ICheckMemberUseCase => ({
  execute: (did) => subscopeFetcher.isMember(did),
});
