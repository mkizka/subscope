import type { DidString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";
import type { clearMemberDataFactory } from "@/app/server/application/login/clear-member-data";

export const removeMemberUseCaseFactory =
  ({
    adminWriter,
    clearMemberData,
  }: {
    adminWriter: IAdminWriter;
    clearMemberData: ReturnType<typeof clearMemberDataFactory>;
  }) =>
  async (did: string, target: DidString) => {
    await adminWriter.removeMember(did, target);
    await clearMemberData(target);
  };
