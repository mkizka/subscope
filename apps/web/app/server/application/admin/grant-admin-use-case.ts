import type { DidString } from "@atproto/syntax";

import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const grantAdminUseCaseFactory = ({
  adminWriter,
}: {
  adminWriter: IAdminWriter;
}) => ({
  async execute(did: string, target: DidString) {
    await adminWriter.grantAdmin(did, target);
  },
});
