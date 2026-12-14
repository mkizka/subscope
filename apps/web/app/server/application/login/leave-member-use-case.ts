import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

export const leaveMemberUseCaseFactory =
  ({
    subscopeWriter,
    memberCache,
  }: {
    subscopeWriter: ISubscopeWriter;
    memberCache: IMemberCache;
  }) =>
  async (did: string) => {
    await subscopeWriter.unsubscribe(did);
    await memberCache.delete(did);
  };
