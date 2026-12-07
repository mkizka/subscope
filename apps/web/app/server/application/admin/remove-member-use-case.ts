import type { DidString } from "@atproto/syntax";

import type { IAdminCommand } from "@/app/server/application/interfaces/admin-command";
import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";

export const removeMemberUseCaseFactory =
  ({
    adminCommand,
    memberCache,
  }: {
    adminCommand: IAdminCommand;
    memberCache: IMemberCache;
  }) =>
  async (did: string, target: DidString) => {
    await adminCommand.removeMember(did, target);
    await memberCache.delete(target);
  };
