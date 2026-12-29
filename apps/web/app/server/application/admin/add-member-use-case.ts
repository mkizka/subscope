import type { AtIdentifierString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const addMemberUseCaseFactory = ({
  adminWriter,
}: {
  adminWriter: IAdminWriter;
}) => ({
  execute(did: string, actor: AtIdentifierString) {
    return adminWriter.addMember(did, actor);
  },
});
