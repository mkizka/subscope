import type { ISubscopeQuery } from "@/app/server/application/interfaces/subscope-query";

export interface ICheckMemberUseCase {
  execute: (did: string) => Promise<boolean>;
}

export const checkMemberUseCaseFactory = ({
  subscopeQuery,
}: {
  subscopeQuery: ISubscopeQuery;
}): ICheckMemberUseCase => ({
  execute: (did) => subscopeQuery.isMember(did),
});
