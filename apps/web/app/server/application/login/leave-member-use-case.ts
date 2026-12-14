import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";
import type { ISubscopeCommand } from "@/app/server/application/interfaces/subscope-command";

export const leaveMemberUseCaseFactory =
  ({
    subscopeCommand,
    memberCache,
  }: {
    subscopeCommand: ISubscopeCommand;
    memberCache: IMemberCache;
  }) =>
  async (did: string) => {
    await subscopeCommand.unsubscribe(did);
    await memberCache.delete(did);
  };
