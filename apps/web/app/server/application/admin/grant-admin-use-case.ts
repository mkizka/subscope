import type { DidString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const grantAdminUseCaseFactory =
  ({ adminWriter }: { adminWriter: IAdminWriter }) =>
  (did: string, target: DidString) =>
    adminWriter.grantAdmin(did, target);
