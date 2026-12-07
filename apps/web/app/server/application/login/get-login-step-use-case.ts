import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { ISubscopeQuery } from "@/app/server/application/interfaces/subscope-query";

export interface IGetLoginStepUseCase {
  execute: (
    did: string | null,
  ) => Promise<"setup" | "login" | "inviteCode" | "member">;
}

export const getLoginStepUseCaseFactory = ({
  subscopeQuery,
  memberCache,
}: {
  subscopeQuery: ISubscopeQuery;
  memberCache: IMemberCache;
}): IGetLoginStepUseCase => ({
  async execute(did) {
    if (!did) {
      return (await subscopeQuery.isInitialized()) ? "login" : "setup";
    }
    const isCached = await memberCache.has(did);
    if (isCached) return "member";
    const isMember = await subscopeQuery.isMember(did);
    if (!isMember) return "inviteCode";
    await memberCache.add(did);
    return "member";
  },
});
