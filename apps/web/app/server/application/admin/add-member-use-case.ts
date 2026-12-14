import type { AtIdentifierString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const addMemberUseCaseFactory =
  ({ adminWriter }: { adminWriter: IAdminWriter }) =>
  (did: string, actor: AtIdentifierString) =>
    adminWriter.addMember(did, actor);
