import type { DidString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";
import type { IMemberCache } from "@/app/server/application/interfaces/member-cache";

export const removeMemberUseCaseFactory =
  ({
    adminWriter,
    memberCache,
  }: {
    adminWriter: IAdminWriter;
    memberCache: IMemberCache;
  }) =>
  async (did: string, target: DidString) => {
    await adminWriter.removeMember(did, target);
    await memberCache.delete(target);
  };
