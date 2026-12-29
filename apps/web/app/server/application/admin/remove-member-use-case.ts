import type { DidString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";
import type { memberDataServiceFactory } from "@/app/server/application/login/member-data-service";

export const removeMemberUseCaseFactory = ({
  adminWriter,
  memberDataService,
}: {
  adminWriter: IAdminWriter;
  memberDataService: ReturnType<typeof memberDataServiceFactory>;
}) => ({
  async execute(did: string, target: DidString) {
    await adminWriter.removeMember(did, target);
    await memberDataService.clear(target);
  },
});
